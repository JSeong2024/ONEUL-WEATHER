"""Optimize shipped PNGs without changing filenames or source artwork composition.

Development-only tool; requires Pillow. Compare composited output at display
and high-DPI sizes on light/dark backgrounds. Never replace with a larger file.
"""
from io import BytesIO
from pathlib import Path
from math import sqrt
import argparse
from PIL import Image, ImageChops, ImageStat

ROOT = Path(__file__).resolve().parents[1]
LOGOS = [
    "docs/assets/icon_OpenStreetMap_negative.png",
    "docs/assets/icon_CAMS_negative.png",
    "docs/assets/icon_open_meteo_negative.png",
]
ICONS = sorted((ROOT / "docs/assets/weather").glob("*.png"))
RESAMPLE = Image.Resampling.LANCZOS

def composite(im, size, bg):
    scaled = im.resize((size, size), RESAMPLE)
    return Image.alpha_composite(Image.new("RGBA", scaled.size, bg), scaled).convert("RGB")

def error_at_sizes(original, candidate, sizes):
    errors = []
    for size in sizes:
        for bg in ("#161D28", "#FFFFFF", "#28476A"):
            delta = ImageChops.difference(composite(original, size, bg), composite(candidate, size, bg))
            rms = ImageStat.Stat(delta).rms
            errors.append(sqrt(sum(x*x for x in rms)/3))
    return max(errors)

def optimize(path, logo, check):
    original_bytes = path.read_bytes()
    with Image.open(BytesIO(original_bytes)) as src:
        src.load()
        original = src.convert("RGBA")
        profile = src.info.get("icc_profile")
    if original.width != original.height:
        raise ValueError(f"Expected square artwork: {path}")
    sizes = (40, 80) if logo else (32, 74, 148)
    candidates = [160, 192, 240, 320, original.width] if logo else [160, original.width]
    best = (original_bytes, original.width, 0.0)
    for dim in sorted(set(x for x in candidates if x <= original.width)):
        image = original if dim == original.width else original.resize((dim, dim), RESAMPLE)
        output = BytesIO()
        kw = {"icc_profile": profile} if profile else {}
        image.save(output, format="PNG", optimize=True, compress_level=9, **kw)
        encoded = output.getvalue()
        with Image.open(BytesIO(encoded)) as decoded:
            actual = decoded.convert("RGBA")
        if ImageChops.difference(image, actual).getbbox(alpha_only=False) is not None:
            raise ValueError(f"PNG roundtrip changed pixels: {path}")
        error = error_at_sizes(original, actual, sizes)
        if error <= 2.0 and len(encoded) < len(best[0]):
            best = encoded, dim, error
    data, dim, error = best
    print(f"{path.relative_to(ROOT)} | {original.width}x{original.height} -> {dim}x{dim} | {len(original_bytes)} -> {len(data)} bytes | max display RMS={error:.3f}")
    if not check and data != original_bytes:
        path.write_bytes(data)
    return len(original_bytes), len(data)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="Report only; do not write files")
    args = parser.parse_args()
    for name, paths, logo in [("logos", [ROOT / p for p in LOGOS], True), ("weather icons", ICONS, False)]:
        stats = [optimize(p, logo, args.check) for p in paths]
        before = sum(a for a,b in stats)
        after = sum(b for a,b in stats)
        print(f"TOTAL {name}: {before} -> {after} bytes ({100*(1-after/before):.2f}% smaller)")

if __name__ == "__main__":
    main()
