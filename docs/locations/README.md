# Administrative catalogs

Detailed administrative selection is limited to South Korea and Japan. Worldwide place search, the country search filter, map selection and coordinate entry are independent of these catalogs. No additional country catalogs are planned for v1.3.0.

## South Korea

Source: Korea Meteorological Administration, Short-term Forecast API grid and latitude/longitude workbook (October 2026 distribution, worksheet `최종 업데이트 파일_20260930`). [API catalog](https://www.data.go.kr/data/15084084/openapi.do). KOGL Type 1 (attribution).

`kr.json` contains 3,839 rows: `[code, province, district, town, nx, ny, latitude, longitude]`. The original grid and coordinates are retained. The catalog contains representative points, not administrative boundaries. Two original Ieodo entries have coordinates (0, 0); these are not verified geographic points. The adapter preserves both codes and the legacy picker behavior.

Regenerate with `python scripts/import-kma-locations.py input.xlsx docs/locations/kr.json` (openpyxl required only for import).

## Japan

The Japanese catalog uses the Digital Agency [Address Base Registry](https://www.digital.go.jp/policies/base_registry_address), prefecture and municipality masters and their representative-point extensions. Data is processed by ONEUL WEATHER under [PDL 1.0 and the ABR terms](https://www.digital.go.jp/policies/base_registry_address_tos). Source archive URLs, SHA-256 checksums and counts are recorded in [manifest.json](jp/manifest.json).

Snapshot: 2026-12-01. 47 prefectures, 1,747 municipality-level records (including six villages in the Northern Territories under the source's administrative classification), 171 designated-city wards. The original national local-government codes and Japanese names are preserved; the English field uses published romanizations or established short names. Korean short names for the prefectures and six sample localities follow [JNTO's Korean destination guides](https://www.japan.travel/ko/destinations/); other names fall back to Japanese. These are representative points, not boundaries. The source classification is not a statement about territorial sovereignty or administration.

The root file, 47 prefecture files and 20 designated-city ward files are fetched only when selected. Raw ZIP/CSV files are not stored. The importer uses Python's standard library: `python scripts/import-jp-locations.py --date 2026-12-01` (or `--input` with the four original ZIP archives). Review any change in counts and checksums before publishing.

## Catalog maintenance

See [catalog format and development notes](../../.github/development/v1.3.0-step02.md). The common catalog format is retained for maintenance. Country chunks contain only immediate children and are loaded on demand. Official codes, original names, verified translations and source/license information are retained separately. No original country dump is required at runtime.

## Display names

The Korean short-name table in `docs/korean-names.js` is keyed by the original code and Korean label. Sources: [Seoul districts (English)](https://english.seoul.go.kr/city-hall/organization-chart/5-districts/), [Seoul districts (Japanese)](https://japanese.seoul.go.kr/family-site/), [Study in Korea regional guide](https://www.studyinkorea.go.kr/ko/life/regionsIntro.do), [VISITKOREA Japanese regional guide](https://japanese.visitkorea.or.kr/svc/whereToGo/allRgn/allRegionList.do), [Cheongju City](https://www.cheongju.go.kr/english/index.do) and [Cheongju Museum of Art](https://cmoa.cheongju.go.kr/english/index.do). Unlisted names retain their original Korean spelling. The catalog and grid values are unchanged.

For global search results, Open-Meteo's GeoNames ID lookup supplies names in the selected language when available. Its canonical fallback is retained when a translation is missing. The lookup does not alter coordinates, administrative codes or the selected identity. No persistent search or translation history is stored.
