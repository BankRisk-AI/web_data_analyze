# Frontend progress

## Done (2026-11-12)

- Updated public periods and preview calls to the `/api/public` endpoints.
- Aligned job details with the backend contract, including `stage`/`validate_data` kinds and attempt counts.
- Added load retry handling, staging-action guards, problem-detail display, and report file timings.

## Done (2026-11-15)

- Added public report-period cascading selector, public dataset views, banks, bank panel charts, cross-section, and raw indicator screens.
- Added Recharts for panel time-series visualisation with null gaps preserved.

## Done (2026-11-16)

- Stage 4c-ui done: added alert overview, profile selection, period heatmap, bank alert timeline, and alert detail screens.
- Heatmap fetches the paginated `/public/alerts` endpoint per period in parallel and caches each profile/filter result.
- Added alert chart, sorting, old-profile detail, not-evaluated, and time-marker tests.
- Upload test failure was timing-dependent: fake XHR completed before the transient processing status could be queried; the status now remains visible with an explicit completed state.

## Backend contract

- `openapi.yaml` version `0.2`, used 2026-11-16.
