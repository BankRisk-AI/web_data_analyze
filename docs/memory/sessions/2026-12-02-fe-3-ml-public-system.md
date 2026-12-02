# FE-3: BNM ML panel, /public charts, /system fix

## Goal
ML panel on /bnm/:id, charts instead of JSON on /public, fix /system.

## Changes
- A: src/pages/bnm/ml/ (MlPanel, MlChart, MlTable, MlCases, regime.ts).
- B: src/lib/periodMatch.ts, src/components/charts/,
  src/components/dataset/, src/pages/public/ (PublicPages split).
- C: src/pages/system/, SystemPage; health -> /health/details.
- src/api/publicData.ts, bnmMl.ts; generated.ts regenerated.

## Modified files
See `git status --short`.

## Verification
typecheck OK; vitest 186 pass (22 files); build OK. No lint script.
Live API not reachable with login; unauthenticated curl: protected
endpoints 401, /health 200 {status}.

## Remaining work
Confirm histogram/scatter/profile field names against the live API.

## Next step
Verify against a logged-in backend; tighten openapi schemas.
