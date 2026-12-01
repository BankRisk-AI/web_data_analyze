# Session 2026-12-01: FRONTEND-AUDIT-1

Goal: read-only audit of the frontend (no fixes).

Output: docs/audit/FRONTEND-AUDIT-1.md (47 findings: 0 critical,
0 high, 16 medium, 26 low, 5 info).

Checks run: git state, tsc (clean), vitest (88/88, 18 s), vite build to
scratchpad (one 716 kB chunk), npm audit --offline (0, not
authoritative), line/size counts, openapi vs backend copy (identical),
client.ts calls vs spec, hand types vs schemas, contrast math.

Not run: e2e (needs backend, DSN, Chromium), live API, network audit.
Unverified: login return-path behaviour (B3).

Top items: BNM fractions shown raw, BNM licence source as link,
warning badge contrast, no stale-response guards, refresh network
blip logs out, thin ModelRow, single bundle, stale docs.

Next: triage the top 10 into fix tasks. No code changed.
