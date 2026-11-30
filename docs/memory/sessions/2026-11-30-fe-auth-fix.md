# Session 2026-11-30: FE-AUTH-FIX

- New src/api/session.ts (csrf, refresh, Web Locks, BroadcastChannel),
  src/api/errors.ts, src/auth/loginError.ts.
- Refresh bug: old refresh POST had no X-CSRF-Token; cold-start /me
  was never refreshed. Fixed from code reading; tests added after the
  fix (mutation check: removing the header or the /me peer probe
  fails a test).
- csrf-failed: one /me + one retry. Login errors by kind.
- RequireAdmin on /upload, /imports, /imports/:id, /processing.
- Dev-mode notice: DEV build only, server must report false.
- Tests: src/test/auth.test.ts, authUi.test.tsx, authHelpers.ts.
- Checks: typecheck OK, 61 tests, build OK.
