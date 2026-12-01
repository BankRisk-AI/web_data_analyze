# Session 2026-12-01: FE-DEPS-UPGRADE

Advisories (npm audit before; all dev-only except react-router):
- tinypool critical (<2.1.2) via vitest 2.1.9 (dev) -> gone with vitest 4.
- vitest critical (UI server <3.2.6), @vitest/mocker moderate
  (<4.1.11), vitest mock injection (<4.1.12), vite-node (dev): patched
  4.1.12.
- vite 5.4.21 high (<=6.4.3: path traversal, server.fs, launch-editor)
  and esbuild 0.21.5 moderate (<=0.24.2) (dev): patched 6.4.4+.
- react-router / react-router-dom 6.30.6 moderate (open redirect via
  backslash, SSR deserializeErrors; <7.18.0) (runtime): patched 7.18.0.

Upgrades (exact pins), checks after each (tsc, 136 tests, build):
- a) vitest 2.1.9 -> 4.1.12. Nothing broke. npm needed
  --legacy-peer-deps (arborist error "edgesOut" with a vite 5/6+ peer
  conflict); that dropped the auto-installed peer
  @testing-library/dom, so it is now an explicit devDependency 10.4.2.
- b) vite 5.4.21 -> 6.4.6, @vitejs/plugin-react 4.7.0 -> 5.2.0.
  Nothing broke: dev server + /api proxy fine, contrast test (?raw css)
  fine. vitest still carries its own nested vite 8.4.0 (its dependency).
- c) react-router-dom 6.30.6 -> 7.18.7 (react-router 7.18.7). Nothing
  broke; the v6 future-flag warnings are gone.

Open redirect: src/lib/returnPath.ts rejects absolute, //host, any
backslash form, control chars, scheme paths, and the encoded variants
(decoded up to 3 times). Tests: a11yMisc.test.tsx (30 inputs), authUi
(login ends in-app).

CI: two blocking audit steps (runtime moderate; all high). Both 0.
Result: 167 tests pass, build OK, audit 0 vulnerabilities.
