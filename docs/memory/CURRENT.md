# Current Project State

## Current work
FE-3b done (2026-12-02): openapi.yaml has strict public schemas;
generated.ts regenerated; charts/profile use the typed shapes
(shape.ts deleted; AmountStats.tsx, sig3 in lib/format.ts).
191 tests pass, typecheck ok, build ok. No lint script in repo.
Legacy PublicProfile/Histogram/Scatter in api/types.ts + client.ts
are still free-form (unused by the pages; not removed).

FE-3 done (2026-12-02): BNM ML panel (src/pages/bnm/ml/, /bnm/:id),
/public charts (src/components/charts, src/components/dataset),
/system fixed. Root cause: page called GET /health (public, only
{status}) and read health.modules.join -> TypeError, blank page; now
GET /health/details, sections independent (src/pages/system/).
New endpoint modules src/api/publicData.ts, bnmMl.ts (types from
generated.ts, regenerated). PublicPages.tsx split into
src/pages/public/. 186 tests pass. Live shape of public analysis bodies still unverified (no login).
client.ts still has long lines (only `export { request, withQuery }`
added).

FE-DEPS-UPGRADE done (2026-12-01): vitest 4.1.12, vite 6.4.6,
@vitejs/plugin-react 5.2.0, react-router-dom 7.18.7,
@testing-library/dom 10.4.2 (explicit); npm audit 0 vulnerabilities;
CI audit steps blocking; return path hardened. 167 tests pass.
Note: vitest keeps a nested vite 8 (tests and build use different vite).

FE-DOCKER-CI done (2026-12-01): Dockerfile (node 20.19.5 -> nginx
1.27.5, non-root, :8080), nginx/ config, .dockerignore, CI workflow
.github/workflows/frontend.yaml, README Docker section. Image 49.7 MB.
Not run: CI on GitHub; the app under the CSP in a browser.

FE-FIX-1 done (2026-12-01): src/lib/format.ts (all numbers),
useAsync/useLoad (race-safe loading, every page effect), models pages
on documented fields, BNM source_url/counted/levels/periods, refresh
retry (no logout on network error), upload session handling, WCAG
contrast, page titles, table labels. 136 tests pass. Audit status in
docs/audit/FRONTEND-AUDIT-1.md (open: A4 A6 A7 B7 C3 C6 F1-F3 G1 G3
G5 H2-H4). Unverified against the live API.

BNM levels (2026-12-01): chart draws per-quarter regulatory
minima/buffer levels from series[].minima (stepAfter, source in
tooltip, table LevelsTable); full licence date; quarter selector from
GET /bnm/periods (quarterRange removed). 90 tests pass. Audit report:
docs/audit/FRONTEND-AUDIT-1.md (47 findings, none fixed yet).

FE-BNM done (2026-12-01): /bnm and /bnm/:id (src/pages/bnm/),
nav Overview. banks()/alerts() normalise rows/total (rowsOf). ML
panel period selector; ChampionPredictionsPanel removed. Tests: 88
pass. No minimum lines on BNM chart (API has none). Live API untested.

FE-BANK-ML done (2026-12-01): ML panel on bank Alerts tab
(src/pages/bankml/) from /ml/banks/{id}/scores + /history only.
Contributions grouped by base_indicator, :missing separate. Tests:
81 pass (src/test/bankml.test.tsx). Unverified vs live API (no
example payload given).

FE-ADMIN-1 done (2026-11-30): admin controls wrapped in AdminOnly
(imports, upload, processing, users, ML); ConfirmDialog + useConfirm
(src/components) replace window.prompt/confirm; ML admin page split in
src/pages/ml/ (form from /ml/options, experiments, models, champion
panel); password policy shown. Client now normalises ML lists: the
backend answers `items`, the old UI read `rows` (models list was
empty against the real API). Champion = status "champion" (no
champion boolean). Tests: 77 pass. Unverified: ml_model card field
names (name, default alert mode) - panel falls back to "not recorded".
No test for the Processing page validate button (wrapped, untested).

FE-AUTH-FIX done (2026-11-30). Auth state/refresh moved to
src/api/session.ts; errors in src/api/errors.ts; login error kinds
in src/auth/loginError.ts. Fixed: refresh now sends X-CSRF-Token
(contract; old code sent none) and probes /me only to detect a peer
tab refresh; cold-start /me with expired access now refreshes (it was
excluded as an /auth/ path); csrf-failed retried once via /me;
token-revoked/-invalid -> "session ended" on /login; network errors
-> ApiError status 0. /upload, /imports(/:id), /processing now
RequireAdmin. e2e opens /upload. Dev-mode "no authentication" is only
honoured when import.meta.env.DEV and /config says false (backend
always answers true; /config itself needs login). Tests: 61 pass.
Open: backend gives 401 invalid-credentials also for lockout, so UI
cannot show "locked" unless a locked code/423/429 is sent.
Earlier: FE-LAYOUT-1 (AppShell in src/layout/, /upload, /banks).

FE-LAYOUT-1 done (2026-11-30): AppShell in src/layout/ (Topbar,
Sidebar, navItems.ts, useSidebarState, layout.css). Issue 8 below
is resolved. "/" -> /banks; upload now at /upload. Sidebar hides
Data and Administration groups for role user. Routes not in the
menu (no list page): /experiments/:id, /indicators/:id/series.
Tests: 27 pass (src/test/shell.test.tsx added). New dep:
lucide-react 1.84.0 (exact). Logo: src/assets/logo.svg (placeholder).
Notes: admin-only Data pages are hidden from the menu only; routes
are not wrapped in RequireAdmin. e2e/run_e2e.py may still use "/"
for upload (not updated). Older analysis:
docs/memory/sessions/2026-11-30-fe-analysis-1.md

## Verified
- typecheck OK; vitest 21/21 pass (4 files); vite build OK
  (bundle 659 kB, > 500 kB warning, no code splitting).
- No lint script. validate_memory.py fails: missing
  `.github/prompts/prompt.txt` (pre-existing, unrelated).

## Confirmed issues
1. No ML admin actions in UI: start experiment, cancel, archive,
   create dataset (api methods exist, no page calls them).
   AdminPages.tsx:25-30 only promote/delete.
2. No BNM page; api has no /api/bnm/* methods.
3. No bank rule-status + ML panel (score, alert mode, SHAP) on bank
   page; no prediction/explanation endpoints wired.
4. Admin-only controls not hidden for role user: UploadPage,
   ImportsPages (load/drop), ProcessingPage (validate) call no
   AdminOnly/useAuth; AdminOnly unused. Server enforces 403.
5. client.ts: 403 csrf-failed not retried; token-revoked/-invalid
   handled only via generic 401 -> authLost.
6. Refresh path: when csrfToken is set, locked refresh calls /me
   instead of refresh, so an expired access token never refreshes
   via that branch (client.ts:70-79); proactive timer in
   AuthProvider uses 0.8*expires but api.refresh result with
   access_expires_in 0 stops rescheduling.
7. Login mapping: any problem -> "Wrong username or password"
   (AuthPages.tsx:15), also for 5xx/network.
8. Layout: Header in App.tsx duplicates brand (sidebar + topbar),
   logo is text "EBA", no image asset (only public/favicon.svg).
   Mobile responsiveness not implemented (collapse is manual).
9. Formatting: 778 lines > 80 cols; dense one-line JSX hurts review.
   Duplicate api methods publicPreview/publicAnalysisPreview,
   periods/publicAnalysisPeriods. Tailwind installed but unused.
10. Weak password policy (12-128 chars) not shown on user form;
   admin pages use window.prompt/confirm.
11. Tests cover alerts, models, public, loading only; none for auth,
   client refresh/CSRF, route guards, admin pages.

## Security (checked)
No localStorage/sessionStorage/IndexedDB use; no dangerouslySetInnerHTML;
no import.meta.env use; all fetches go through client.ts (2 raw fetch
calls to /api/auth inside it, plus XHR upload with CSRF header).

## Unknowns
- Whether generated.ts is used anywhere (not imported by src).
- Backend openapi.yaml differs textually from the repo copy (repo copy
  newer, +1859 lines uncommitted); path sets equal.

## Next step
FE-LAYOUT-1: extract AppShell (navbar + role-aware sidebar) from
App.tsx; then FE-ML-1 (ML admin actions), FE-BNM-1 (Moldova page),
FE-AUTHTEST-1 (auth/client tests). Keep files <= 300 lines.

## Important constraints
- 80 chars/line, <= 300 lines per file, preserve contracts,
  no state-changing git commands.
