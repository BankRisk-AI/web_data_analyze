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

## Done (2026-11-21)

- 5f-1 done: added read-only ML API types/client methods, Models registry, model detail, job progress, and champion prediction panel.
- The ML response schemas in `openapi.yaml` are `{}`, so stable fields are normalized defensively in the UI.
- Next = 5f-2 (experiment wizard, options-driven); 5f-3 (champion/archive/delete actions with exact-name confirmation and protected-model affordances).
