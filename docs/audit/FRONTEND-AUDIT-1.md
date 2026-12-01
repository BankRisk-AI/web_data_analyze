# FRONTEND-AUDIT-1

Read-only audit of eba-ingest-ui. Date 2026-12-01. HEAD 1759429 (main).
Nothing was fixed. Contract: this repo's `openapi.yaml` (identical to the
backend `docs/openapi.yaml`, `diff` = 0 lines) and the backend's
`docs/design/ui_auth_contract.md` (cited as UAC).

Severity counts (47 findings, 0 critical):

| severity | count |
|---|---|
| critical | 0 |
| high | 0 |
| medium | 16 |
| low | 26 |
| info | 5 |

By area: A 7, B 7, C 6, D 6, E 5, F 3, G 5, H 4, I 4 (total 47).

No critical or high finding: no auth bypass, no secret exposure, no
page broken against the contract. The BanksPage `rows.map` crash was
a test-fake shape, not the real API (contract says `rows`); the
normalisation added in FE-BNM already covers it.

## Status after FE-FIX-1 (2026-12-01)

fixed: A1 A2 A3 A5 B1 B2 B3 B4 C1 C2 C4(ML) D1 D2 D3 D4 E1 E3 E4 E5
partly: A3 (ML admin panel still guesses keys: ml/mlFields.ts), B5 (ErrorBox
still prints type/status), C4 (BNM bank list error not shown), C5 (bad id
shows a spinner, no request), E2 (BNM and ML have table alternatives; the
alert, panel, cross-section and histogram charts do not), G2, G4, H1, I1
(CURRENT.md updated; README and PROJECT.md not)
open: A4 A6 A7 B7 C3 C6 F1 F2 F3 G1 G3 G5 H2 H3 H4
info (no action): B6 D5 D6 I2 I3 I4

Details of each fix: docs/memory/sessions/2026-12-01-fe-fix-1.md.

## Top 10 to fix first

1. D1 BNM ratios are fractions shown raw (0.2364), no % (thesis: yes).
2. A1 BNM licence "source" is text ("to verify: BNM decision"), rendered
   as a broken link (thesis: yes).
3. E1 Warning badge contrast 3.72:1 (thesis screenshots).
4. A2 BNM descriptive checks with `counted:false` not marked superseded.
5. C1 No stale-response guard in ~30 data effects (race on fast changes).
6. B1 A transient network error during refresh logs the user out.
7. A3 Model/experiment detail reads guessed keys; contract has 5 fields.
8. F1 One 716 kB chunk (210 kB gzip), no code splitting.
9. B2 Upload (XHR) skips refresh, CSRF retry and session handling.
10. I1 Stale docs: CURRENT.md "Confirmed issues", "no localStorage",
    README (upload only, 12 tests, 58 kB).

## Findings

Format: id | area | severity | thesis-visible. Effort S/M/L.

### A. Contract conformance

**A1 | A | medium | thesis yes | S** BNM licence source shown as link.
- Evidence: `src/pages/bnm/BankState.tsx:12` `<a href={l.source}>`;
  UAC line 79: source is text "to verify: BNM decision"; "show the
  to verify".
- Impact: relative/broken link; the "to verify" caveat is hidden.
- Fix: show the text; link only when it starts with `https://`.

**A2 | A | medium | thesis yes | S** `counted:false` not shown.
- Evidence: `src/pages/bnm/QuarterDetail.tsx` Checks table ignores
  `counted`, `source_row`, `limit_source`; UAC line 84: `counted:false`
  is an older definition superseded in 2019Q2.
- Impact: a superseded limit looks current next to a live one.
- Fix: add a "superseded in 2019Q2" marker and the source column.

**A3 | A | medium | thesis yes | M** Model detail reads guessed keys.
- Evidence: openapi `ModelRow` lists model_id, experiment_id,
  algorithm, status, protected (+ additionalProperties);
  `src/pages/ModelsPages.tsx:56-62` tries `shap`, `global_shap`,
  `shap_importance`, `fold_metrics`, `folds`, `dataset_hash`,
  `content_hash`, `model_name`, `name`.
- Impact: blanks ("—") if the backend uses other keys; unverifiable.
- Fix: ask backend to type ModelRow/card; map exact keys; test.

**A4 | A | medium | no | S** `generated.ts` stale and unused.
- Evidence: `grep -c "ml/banks" src/api/generated.ts` = 0, "bnm" = 0;
  no import of it in `src` (grep); 5414 lines.
- Impact: false sense of typing; PROJECT.md:25 claims it.
- Fix: regenerate and use for types, or delete it.

**A5 | A | low | no | S** BNM quarter list is derived.
- Evidence: `src/pages/bnm/quarters.ts` builds quarters from
  first/last_quarter; UAC line 80: `/bnm/status` answers 404 for a
  quarter without data, 422 for a bad period. `BnmPage.tsx` shows a
  raw ErrorBox for that.
- Fix: map 404 to "no data for this quarter".

**A6 | A | low | no | S** Type gaps. `PublicPeriod` lacks `rows_sov`;
  `IssueModel` lacks `seconds` (types.ts:105,123); BankAlerts rows and
  PanelSeries periods are `Record<string, unknown>` (contract is
  `additionalProperties: true`, so reads are unchecked).

**A7 | A | low | no | S** Unused API surface: `mlPredictions` (0
  callers), `mlPage` for it, duplicate `periods`/`publicAnalysisPeriods`
  and `publicPreview`/`publicAnalysisPreview` (client.ts).

### B. Authentication and security

**B1 | B | medium | no | S** Network blip = "session ended".
- Evidence: `src/api/session.ts:52` `fetch` is not wrapped; a throw
  reaches `AuthProvider.tsx:53` `.catch(() => clear(true))`.
- Impact: Wi-Fi drop at refresh time logs the user out.
- Fix: on a network error keep the session and retry shortly.

**B2 | B | medium | no | M** Upload bypasses the shared request path.
- Evidence: `client.ts:88-125` XHR sets the CSRF header but has no
  401 `token-expired` refresh, no `csrf-failed` retry, no
  `sessionLost`. UAC line 32-48 requires both.
- Impact: upload after idle fails with a generic "Request failed".
- Fix: retry once after `refreshSession()` / `/auth/me`.

**B3 | B | low | no | S** Login return path unvalidated.
- Evidence: `AuthPages.tsx:8,13` `navigate(returnPath)` from the
  `return` query. Not exercised here; React Router treats it as an
  in-app path, so an off-site redirect was not demonstrated
  (unverified). `//host` may throw in `pushState`.
- Fix: accept only paths starting with a single `/`.

**B4 | B | low | no | S** `href` from data without scheme check
  (`BankState.tsx:12`); `rel="noreferrer"` is set (good), so no
  `window.opener` leak. A `javascript:` value would execute.

**B5 | B | low | no | S** Error text leaks internals: ErrorBox prints
  `problem.type` and status (`Common.tsx:4-13`); upload `onerror` says
  "Is `python -m eba_ingest serve` running?" (`client.ts:99`).

**B6 | B | info | no | -** `localStorage` holds the sidebar preference
  only (`useSidebarState.ts:7,18`); no tokens or user data. No
  `dangerouslySetInnerHTML`, `innerHTML`, `eval` (grep). CURRENT.md:89
  "no localStorage" is therefore stale.

**B7 | B | low | no | S** `me()` failure of any kind (5xx, network)
  is treated as logged out (`AuthProvider.tsx:42-49`).

### C. Data loading and state

**C1 | C | medium | partly | M** No stale-response guard.
- Evidence: `grep AbortController|cancelled|stopped` finds only
  `useJob.ts`. Examples: `PublicPages.tsx:50` (search typing),
  `BnmPage.tsx:24` (profile/quarter switch), `BnmBankPage.tsx:25`,
  `BankMlPanel.tsx:59` (period). 79 `api.*` calls in pages, 30 inside
  effects.
- Impact: a slow older answer overwrites a newer one; for BNM/ML this
  can show a status under the wrong profile label (thesis risk).
- Fix: an `ignore` flag or AbortController in a shared `useAsync`.

**C2 | C | medium | no | S** `useJob` stops on first error
  (`useJob.ts:19`): no retry; progress freezes on a transient failure.
  Polling itself ends on completed/failed/cancelled and backs off to
  10 s (correct).

**C3 | C | medium | no | M** Heatmap fan-out. `AlertsPages.tsx:54`
  `fetchAllAlerts` requests every period x pages of 1000 (max 1000 per
  contract) in parallel, cached in a ref but unbounded.

**C4 | C | low | no | S** Swallowed errors: ML history
  (`BankMlPanel.tsx:57`) and BNM bank list (`BnmBankPage.tsx:23`)
  `catch(() => undefined)`; chart or state line vanishes silently.

**C5 | C | low | no | S** `BankDetailPage` uses `Number(id)`; `/banks/x`
  calls `/public/banks/NaN/panel` (422 shown). No guard.

**C6 | C | low | partly | S** ML panel hides LR/RF when the champion has
  no score, and says "no model scored it" when no champion exists
  (`BankMlPanel.tsx` `scored`).

### D. Correctness of what is shown

**D1 | D | medium | yes | S** BNM units. UAC line 75: ratios are
  fractions (0.2364 = 23.64%). `SeriesChart.tsx` plots raw values with
  a bare `YAxis`; rule values/thresholds and checks print raw
  (`QuarterDetail.tsx`). LCR may be a ratio too.
- Fix: format ratios as %, state the unit.

**D2 | D | low | yes | S** "Events caught" = round(recall x n_events)
  (`helpers.ts:56`) is derived and shown as exact ("10 of 50").
  Mark as approximate or ask the backend for the count.

**D3 | D | low | no | S** Three period formats: alerts `YYYYMM`
  (pattern `^[0-9]{6}$`), ML `YYYY-MM`, BNM `YYYYQn`. No shared helper;
  markers rely on the string "201809" (`AlertsPages.tsx`). Month
  extraction is string slicing (`monthOf`), so no time-zone bug.

**D4 | D | low | yes | S** `thresholdAlert` picks any non-default
  alert with a threshold and labels it "Validation threshold"
  (`helpers.ts:47`, `BankMlPanel.tsx`); correct only for
  `operating_point_validation_f2`.

**D5 | D | info | yes | -** Score label: "risk score (ranking, not a
  calibrated probability)" appears in two places; "probability" only in
  that disclaimer (grep). Contract field is still named `probability`
  in `PredictionRow` (not shown anywhere now).

**D6 | D | info | yes | -** BNM profile `<select>` text ("Sensitivity:
  EBA NPL thresholds") differs from the contract label; the status line
  shows the API label, with "(non-regulatory)". Acceptable.

### E. Accessibility

**E1 | E | medium | yes | S** Warning badge contrast 3.72:1
  (`#b9682c` on `#fff1df`, `.72rem`, `styles.css:39`); AA needs 4.5.
  Others: ok 4.63, bad 5.41, info 7.70, muted on white 5.09, link 6.17.

**E2 | E | medium | yes | M** Charts lack a text alternative except
  the ML contribution list: SeriesChart, ScoreHistory, alert and
  panel charts have no table or summary.

**E3 | E | low | no | S** No `document.title` anywhere (0 hits).

**E4 | E | low | no | S** Off-canvas sidebar closes on Escape and
  backdrop but moves/traps no focus. ConfirmDialog is correct (focus in,
  trap, Escape, restore focus).

**E5 | E | low | no | S** 14 tables without `aria-label`, 0 `<caption>`.
  Status uses text in badges, so colour is not the only signal (ok).

### F. Performance

**F1 | F | medium | no | M** One chunk: `index-*.js` 716.03 kB, 210.14
  kB gzip; Vite warns > 500 kB. Recharts and all pages load at start.
  Fix: `React.lazy` per route, `manualChunks` for recharts.

**F2 | F | low | no | S** Bank page issues about 6 requests (panel,
  features, profiles, alerts, ML scores, history); ok but unshared.

**F3 | F | low | no | S** Tables render all rows (cross-section,
  SystemPage preview 50-200); no virtualisation. Acceptable now.

### G. Architecture and code quality

**G1 | G | medium | no | L** 591 lines over 80 chars (rule in
  AGENTS.md); worst: types.ts 77, client.ts 73, loading.test 50,
  styles.css 49, PublicPages 49, ProcessingPage 45, AlertsPages 41.
  Dense one-line JSX hurts review. No file over 300 (except
  generated.ts).

**G2 | G | low | no | M** Legacy pages (PublicPages, AlertsPages,
  ProcessingPage, ModelsPages) mix fetch, state and markup; newer
  code (`bankml/`, `bnm/`, `ml/`) is split. Two styles coexist; no
  shared data hook.

**G3 | G | low | no | S** Tailwind installed and its directives load
  (`styles.css:1-3`) but no utility class is used; preflight only.

**G4 | G | low | no | S** Dead code: `currentUserFromMe`
  (AuthProvider.tsx:85), `mlPredictions`, duplicates in A7.

**G5 | G | low | no | S** `Number()` casts and `String(row.x)` on
  `unknown` rows are common in legacy pages.

### H. Tests

88 tests, 11 files, 18.2 s total (tests 10.8 s). Typecheck 21 s.

**H1 | H | medium | no | M** Untested by risk: upload XHR retry (B2),
  `useJob` errors/backoff, Processing validate button, heatmap, race
  conditions, model/experiment detail with real keys, BNM chart,
  admin user dialogs beyond basics.

**H2 | H | low | no | S** Fakes are hand-written from the same
  assumptions as the code; none validates against the schema, which
  is how the earlier `rows`/`items` drift went unnoticed.

**H3 | H | low | no | S** stderr noise: 9 React Router future-flag
  warnings (v7_startTransition, v7_relativeSplatPath); no errors now.

**H4 | H | low | no | S** `e2e/run_e2e.py:21` opens `/upload` and waits
  for "development mode: no authentication"; stale since login. Not
  run (needs backend, DSN, Chromium).

### I. Build, configuration and docs

**I1 | I | medium | no | S** Stale docs. CURRENT.md "Confirmed issues"
  1-11 (lines 59-87) are mostly resolved; line 89-91 "no localStorage";
  README.md describes upload only (12 tests, 58 kB); PROJECT.md:10
  Tailwind note and :25 `generated.ts`.

**I2 | I | low | no | S** `vite.config.ts` proxy `/api` to
  `API_TARGET` (default :8000); no `.env` use in source
  (`import.meta.env.DEV` only). Production source maps: none (0
  `sourceMappingURL`). `npm audit --offline` printed "found 0
  vulnerabilities" but offline results are not reliable.

**I3 | I | info | no | -** No lint script; `validate_memory.py` fails
  on missing `.github/prompts/prompt.txt` (pre-existing).

**I4 | I | info | no | -** `build` = `tsc --noEmit && vite build`; OK.

## Contract mismatch table

| call | contract | frontend | effect |
|---|---|---|---|
| GET /bnm/banks | source = text | `<a href>` | broken link |
| GET /bnm/banks/{id}/quarters | `counted` | ignored | stale limit |
| GET /bnm/* ratios | fractions | raw | no % |
| GET /bnm/status | 404 no data | raw error | rough UX |
| GET /ml/models/{id} | 5 fields | guessed keys | blanks |
| GET /ml/experiments/{id} | thin row | guessed keys | blanks |
| POST /imports (XHR) | CSRF, refresh | no retry | 401 fails |
| GET /public/periods | `rows_sov` | missing | none |
| GET /public/banks | `rows` | `rows` (+items) | ok |
| GET /ml/* lists | `items` | mapped to rows | ok |
| generated.ts | whole spec | no ml/bnm | stale |

Method, path and query names of all 44 `api.*` calls were compared
with the spec (by reading client.ts against openapi paths): no
renamed or removed route found. bank_id: public/ML integer,
BNM string: matched (`BankSummary` integer, `BankInfo.id` string).

## Verified correct

- Refresh single-flight per tab (promise) and across tabs (Web Locks +
  /me probe); CSRF header on every non-GET incl. refresh/logout;
  `csrf-failed` retried once via /me; logout broadcast.
- Dev bypass only when `import.meta.env.DEV` (false in build).
- Admin routes wrapped in `RequireAdmin`; admin controls in
  `AdminOnly`; sidebar hides Data/Administration for role user.
- No tokens in storage; no HTML injection sinks; no source maps.
- Cookie `eba_csrf` read as the contract allows.
- useJob cleans timer and ignores late answers after unmount.
- ConfirmDialog focus trap, Escape, focus restore, type-to-confirm.
- ML contributions grouped by `base_indicator`, `:missing` excluded
  from sums; rank/percentile read from the API, not recomputed.
- BNM: failed vs no longer reported distinct; profile label shown;
  503 `bnm-unavailable` handled as a message; run block and notes shown.
- Typecheck clean; 88/88 tests; build succeeds.

## Appendix: Phase 1 outputs

- git: branch main; HEAD 1759429 "fix bnm data"; status clean at start.
- Scripts: dev, build (`tsc --noEmit && vite build`), preview,
  typecheck, test (`vitest run`), e2e, gen:api.
- Dependencies: lucide-react 1.84.0, react ^18.3.1, react-dom
  ^18.3.1, react-router-dom ^6.26.2, recharts ^3.10.1. Dev: vite
  ^5.4.3, vitest ^2.1.0, typescript ^5.5.4, tailwindcss ^3.4.19,
  postcss ^8.5.34, autoprefixer ^10.7.1, jsdom ^25, testing-library
  (react 16, jest-dom 6.5, user-event 14.5), @vitejs/plugin-react ^4.3.1.
- Unused: tailwindcss/postcss/autoprefixer have no utility use (G3);
  all runtime deps are imported (react 36 files, router 27, recharts
  6, lucide 3, react-dom 1).
- `npm audit --offline`: "found 0 vulnerabilities" (offline; not
  authoritative, no network check done).
- tsc: clean, 21 s.
- vitest: 11 files, 88 tests passed, duration 18.22 s (transform
  2.38 s, collect 16.06 s, tests 10.77 s, environment 12.71 s).
  Warnings: 9 x 2 React Router future flags; errors: none.
- build (scratchpad outDir): index.html 0.46 kB; assets/index-*.css
  18.05 kB (4.87 gzip); assets/index-*.js 716.03 kB (210.14 gzip); one
  chunk; > 500 kB warning; built in 7.6 s.
- Size: files > 300 lines: generated.ts (5414) only. Lines > 80:
  591 in source (excluding generated.ts).
