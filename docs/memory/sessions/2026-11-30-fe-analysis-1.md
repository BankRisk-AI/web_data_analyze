# Session 2026-11-30: FE-ANALYSIS-1

Scope: read-only analysis; only docs/memory edited.
- Inventoried stack, routes, auth, API client (see PROJECT.md).
- Compared client.ts with openapi.yaml and ui_auth_contract.md.
- Unused backend routes: /api/bnm/*, /api/health/details,
  /api/ml/models/compare, /api/auth/token (API clients only).
- Gaps: ML actions, BNM page, bank ML panel, admin gating of
  controls, 403 csrf retry, auth tests (see CURRENT.md).
- Checks: typecheck OK, 21 tests pass, build OK, no lint script.
- validate_memory.py fails on missing .github/prompts/prompt.txt.
