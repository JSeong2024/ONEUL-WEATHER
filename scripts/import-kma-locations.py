"""Convert a KMA grid/coordinate workbook to the public region catalog."""
import argparse
import json
from pathlib import Path
import openpyxl

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
book = openpyxl.load_workbook(args.source, read_only=True, data_only=True)
sheet = book.active
iterator = sheet.values
header = next(iterator)
columns = ['행정구역코드', '1단계', '2단계', '3단계', '격자 X', '격자 Y', '위도(초/100)', '경도(초/100)']
indexes = [header.index(name) for name in columns]
rows, seen = [], set()
for line in iterator:
    if not any(line):
        continue
    code, province, district, town, nx, ny, lat, lon = [line[i] for i in indexes]
    code = str(code)
    if len(code) != 10 or not code.isascii() or not code.isdigit() or code in seen or not province:
        raise ValueError(f'Invalid or duplicate region code: {code}')
    nx, ny, lat, lon = int(nx), int(ny), round(float(lat), 6), round(float(lon), 6)
    if not (1 <= nx <= 149 and 1 <= ny <= 253 and -90 <= lat <= 90 and -180 <= lon <= 180):
        raise ValueError(f'Invalid grid or coordinates: {code}')
    rows.append([code, str(province), str(district or ''), str(town or ''), nx, ny, lat, lon])
    seen.add(code)
if not rows:
    raise ValueError('Empty catalog')
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_text(json.dumps({'version': 1, 'sourceSheet': sheet.title, 'rows': rows}, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
print(f'{len(rows)} regions; {args.output.stat().st_size:,} bytes')
book.close()
