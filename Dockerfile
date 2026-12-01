# syntax=docker/dockerfile:1.7
# Stage 1: install, typecheck, test and build (the image fails if any fails).
FROM node:20.19.5-alpine3.22 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npm run typecheck
RUN npm test
RUN npm run build

# Stage 2: static files + reverse proxy, as a non-root user.
FROM nginx:1.27.5-alpine AS runtime
# Only these variables are substituted into the template (no secrets here).
ENV NGINX_ENVSUBST_FILTER="^(API_UPSTREAM|DNS_RESOLVER|MAX_BODY_SIZE)$" \
    API_UPSTREAM=api:8000 \
    DNS_RESOLVER=127.0.0.11 \
    MAX_BODY_SIZE=1000m
COPY nginx/nginx.conf /etc/nginx/nginx.conf
COPY nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
# The entrypoint renders the template into conf.d at start: it must be
# writable by the unprivileged user, as must the temp and cache dirs.
RUN rm -f /etc/nginx/conf.d/default.conf \
 && chown -R nginx:nginx /etc/nginx/conf.d /var/cache/nginx \
 && chmod -R a+rX /usr/share/nginx/html
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
