#!/usr/bin/env bash
# Show the state of every service plus a local health check.
# shellcheck source=deploy/scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

printf '%-34s %s\n' UNIT STATE
for unit in "${ALL_SERVICES[@]}"; do
    printf '%-34s %s\n' "$unit" "$(systemctl is-active "$unit" 2>/dev/null || true)"
done

if command -v curl >/dev/null; then
    code="$(curl -s -o /dev/null -w '%{http_code}' -H "Host: $DOMAIN" http://127.0.0.1/up || true)"
    printf '%-34s %s\n' "GET /up (Host: $DOMAIN)" "$code"
fi
