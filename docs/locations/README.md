# Administrative catalogs

Detailed selection is available for South Korea. Japan is planned; no Japanese catalog is shipped yet. Other countries remain available through place search and coordinates.

## South Korea

Source: Korea Meteorological Administration, Short-term Forecast API grid and latitude/longitude workbook (October 2026 distribution, worksheet `최종 업데이트 파일_20260930`). [API catalog](https://www.data.go.kr/data/15084084/openapi.do). KOGL Type 1 (attribution).

`kr.json` contains 3,839 rows: `[code, province, district, town, nx, ny, latitude, longitude]`. The original grid and coordinates are retained. The catalog contains representative points, not administrative boundaries. Two original Ieodo entries have coordinates (0, 0); these are not verified geographic points. The adapter preserves both codes and the legacy picker behavior.

Regenerate with `python scripts/import-kma-locations.py input.xlsx docs/locations/kr.json` (openpyxl required only for import).

## Additional countries

See [catalog format and development notes](../../.github/development/v1.3.0-step02.md). Country chunks contain only immediate children and are loaded on demand. Official codes, original names, verified translations and source/license information are retained separately. No original country dump is required at runtime.
