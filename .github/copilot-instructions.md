# Copilot instructions for `eba-ingest-ui`

## Build, test, and run commands

- Install dependencies with `npm install`.
- Start the Vite development server with `npm run dev`. It serves on `http://localhost:5173` and proxies `/api` to `http://localhost:8000`. Set `API_TARGET=http://host:port` to use another backend.
- Type-check with `npm run typecheck`.
- Build the production UI with `npm run build`; this runs `tsc --noEmit` and then `vite build`.
- Run the unit/component suite with `npm test`.
- Run one test file with `npm test -- --run src/test/loading.test.tsx`.
- Run one test by name with `npm test -- --run src/test/loading.test.tsx -t "shows an import and a 404"`.
- Run the real-stack browser check with `npm run e2e -- <directory-with-original-files> <postgres-dsn>`. It requires Chromium, Playwright's Python package, PostgreSQL, the backend on port 8000, a second backend on port 8001 with the 1 MB limit, and the Vite dev server. The script writes screenshots to `e2e/screenshots/`.
- There is no lint script or lint configuration in this repository. Use the TypeScript check and production build as the static validation gates.

For local backend integration, follow `README.md`: initialize the database with `python -m eba_ingest init-db`, then run `python -m eba_ingest serve --storage ./storage`. A single-process deployment can serve `dist` through the backend with `--ui-dir ./dist`.

## Architecture

- This is a standalone React 18 + TypeScript frontend built by Vite. `src/main.tsx` mounts `App`, while `src/App.tsx` owns the browser routes and top navigation.
- `src/api/client.ts` is the only API boundary. It prefixes JSON requests with `/api`, serializes repeatable query parameters, converts non-2xx responses into `ApiError` problem details, and uses `XMLHttpRequest` for upload progress. Keep endpoint paths and request/response types aligned with `openapi.yaml`.
- `src/api/types.ts` mirrors the OpenAPI/backend models. Add or update types there before consuming a new endpoint; do not spread ad-hoc response shapes through pages.
- The UI is organized by workflow:
  - `UploadPage` handles local file selection/validation and multipart upload.
  - `ImportsPages` lists imports, displays reports, drops staging tables, and exposes import/job/load operations.
  - `ProcessingPage` selects a staged import/dataset and exposes preview, profile, null analysis, histogram, scatter, and validation tabs.
  - `SystemPage` exposes health/meta information, active public periods, and public dataset previews.
  - `ImportReport` and `Common` contain shared report, error, badge, and loading presentation.
- The backend is expected to own validation, file recognition, staging/public-table transitions, query limits, and long-running jobs. The frontend should request server configuration (`/config` and `/processing/config`) rather than duplicating backend limits.
- Development uses Vite's `/api` proxy; production can be served by the Python backend. Do not introduce a separate browser-side base URL unless the proxy/deployment contract is changed deliberately.

## Repository-specific conventions

- API errors follow RFC 9457-style `application/problem+json`. Preserve `type`, `title`, `status`, and `detail` in `ApiError`, and render the server detail through `ErrorBox`; do not replace useful server errors with generic success-shaped fallbacks.
- Keep all API calls in `src/api/client.ts`. Pages should call typed `api` methods and handle loading/error state locally.
- Use the server-provided limits and enumerations. In particular, processing controls must respect values from `ProcessingConfig`, and upload controls must use `AppConfig`.
- Query arrays are encoded as repeated query keys by `withQuery`; use array values for OpenAPI repeatable parameters such as `dim` and `columns`.
- Keep upload behavior based on `FormData` with repeated `files` fields and optional `edition`. `fetch` is intentionally not used for uploads because the UI reports upload progress through `XMLHttpRequest`.
- Long-running import, validation, and load operations are job-backed. Use the import detail/job endpoints to display status and progress instead of assuming a POST completes the operation.
- The staged/public distinction is meaningful: staging datasets are selected through `/imports/{import_id}/datasets` and public data through `/periods` plus `/versions/{version_id}/datasets/{dataset}/preview`.
- Tests use Vitest with a jsdom environment and Testing Library. API calls are mocked by route keys such as `GET /imports/5`; upload tests use the fake `XMLHttpRequest` helper in `src/test/helpers.ts`.
- TypeScript is strict with `noUnusedLocals`, `noUnusedParameters`, and `noFallthroughCasesInSwitch`. Keep imports and callback parameters clean so `npm run typecheck` remains authoritative.
- The visible UI copy is currently English, even though parts of the repository documentation are Romanian. Preserve the existing UI language unless a localization change is intentional.
