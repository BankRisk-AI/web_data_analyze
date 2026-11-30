# Project Overview

## Purpose
Frontend for EBA Analyst (EBA Data Explorer): loading, processing,
public data, alerts, ML models, admin. Backend: eba_analyst API.

## Technology stack (verified 2026-11-30)
- React 18.3, react-router-dom 6.26, TypeScript 5.5 (strict via tsc)
- Vite 5.4 + @vitejs/plugin-react, npm (package-lock.json)
- Recharts 3.10 (charts). Tailwind 3.4 + PostCSS configured but
  `styles.css` is plain hand-written CSS (no @apply, no utility use)
- No component kit, no icon library (nav icons are unicode glyphs)
- Tests: vitest 2 + Testing Library + jsdom. No linter configured.
- Env: none read in client; vite.config.ts uses API_TARGET (dev proxy)

## Architecture
- `src/main.tsx` -> `App.tsx` (BrowserRouter > AuthProvider >
  AppContent). Header (sidebar + topbar) and all routes live in App.tsx.
- `src/auth/AuthProvider.tsx`: context, RequireAuth, RequireAdmin,
  AdminOnly (AdminOnly is not used by any page).
- `src/api/client.ts`: single `request()` (fetch, credentials include,
  X-CSRF-Token on non-GET, Problem+JSON -> ApiError, 401 token-expired
  -> single-flight refresh with Web Locks + BroadcastChannel "eba-auth"),
  `uploadFiles` (XHR for progress), `api` object (all endpoints).
- `src/api/types.ts` hand-written; `generated.ts` from openapi.yaml
  (`npm run gen:api`), not imported by app code (verify before use).
- `src/pages/*`: page components with local useState/useEffect; no
  data library, no global store. `src/hooks/useJob.ts` job polling.
- `src/components`: Common (ErrorBox, Spinner, Badge), ImportReport.
- Contract: root `openapi.yaml` (not src/api/); backend copy at
  /var/projects/python/eba_analyst/docs/openapi.yaml (same 71 paths).

## Routes
Public: /login, /403. Auth: / (upload), /imports, /imports/:id,
/processing, /system, /public, /banks, /banks/:id, /alerts,
/alerts/heatmap, /alerts/:id, /models, /models/:id, /experiments/:id,
/cross-section, /indicators/:id/series. Admin: /admin/users,
/admin/audit, /admin/ml.

## Frontend conventions (observed, not followed everywhere)
Target 80 cols / 300 lines per file. Reality: 778 source lines exceed
80 cols (pages are dense one-liners); all files are under 300 lines.

## Development commands
dev, build (tsc + vite build), typecheck, test (vitest run), e2e
(python e2e/run_e2e.py), gen:api. No lint script.
Memory check: `python3 scripts/validate_memory.py`.

## Important constraints
Preserve API contracts. Owner stages and commits (no state-changing git).
