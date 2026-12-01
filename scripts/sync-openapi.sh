
#!/usr/bin/env bash

set -euo pipefail

BACKEND_OPENAPI="/var/projects/python/eba_analyst/docs/openapi.yaml"
FRONTEND_OPENAPI="/var/projects/webstorm/eba-ingest-ui/openapi.yaml"

echo "Synchronizing OpenAPI specification..."

if [[ ! -f "$BACKEND_OPENAPI" ]]; then
    echo "ERROR: Backend OpenAPI file not found:"
    echo "$BACKEND_OPENAPI"
    exit 1
fi

if ! command -v cmp >/dev/null 2>&1; then
    echo "ERROR: cmp command not found."
    exit 1
fi

if [[ -f "$FRONTEND_OPENAPI" ]] && cmp -s "$BACKEND_OPENAPI" "$FRONTEND_OPENAPI"; then
    echo "OpenAPI is already up to date."
    exit 0
fi

cp "$BACKEND_OPENAPI" "$FRONTEND_OPENAPI"

echo "SUCCESS: Frontend OpenAPI updated."
