# Korean region catalog

Source: Korea Meteorological Administration, Short-term Forecast API grid and latitude/longitude workbook (October 2026 distribution; worksheet `최종 업데이트 파일_20260930`). [API catalog](https://www.data.go.kr/data/15084084/openapi.do). KOGL Type 1 (attribution).

`kr.json` is generated from the provided workbook. The row layout is
`[administrative code, province, district, town, nx, ny, latitude, longitude]`.
The official grid values are retained; the geographic coordinates are rounded to six decimal places. This is a representative-point catalog, not administrative boundaries. No private locations are included. The original workbook is not required at runtime.

The full October 2026 catalog has 3,839 rows. Replace the placeholder with the generated catalog before merging. To regenerate: `python scripts/import-kma-locations.py input.xlsx docs/locations/kr.json` (requires openpyxl).
