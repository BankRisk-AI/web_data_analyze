# Session 2026-12-01: FE-DOCKER-CI

- Dockerfile: node:20.19.5-alpine3.22 (npm ci, typecheck, test, build)
  -> nginx:1.27.5-alpine, user nginx, port 8080, HEALTHCHECK /healthz.
  Image eba-ui:local 49.7 MB; build 2m19s with tests inside.
- nginx/: nginx.conf (unprivileged, temp in /tmp), default.conf.template
  (envsubst API_UPSTREAM=api:8000, DNS_RESOLVER=127.0.0.11,
  MAX_BODY_SIZE=1000m), security-headers.conf (included per location).
- MAX_BODY_SIZE: backend EBA_MAX_MB default 200 per file
  (GET /api/config max_upload_mb); 1000m = five files. Unverified: the
  live backend value.
- CSP: default-src 'self'; script-src 'self'; style-src 'self'
  'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src
  'self'; object-src 'none'; base-uri/form-action 'self';
  frame-ancestors 'none'. 'unsafe-inline' for styles is needed by React
  style props (Recharts); no inline scripts, no external fonts.
- CI: .github/workflows/frontend.yaml (check job, docker job).
- README: Docker section (Romanian) with run and compose snippet.
- Checked with a stub upstream (503): index, deep link /banks/1,
  asset gzip + immutable, missing asset 404, /api passes 503 and
  Set-Cookie, Host/XFF/XFP/X-Request-ID forwarded, 413 on body > limit,
  502 when the upstream does not resolve, healthy. Not checked: the app
  under the CSP in a browser; the CI workflow (not run on GitHub).
