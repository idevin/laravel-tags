#!/usr/bin/env bash
# Stop the application services. nginx and PHP-FPM are shared, so they stay up unless --all is given.
# shellcheck source=deploy/scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
require_root

units=("${APP_SERVICES[@]}")
if [[ "${1:-}" == "--all" ]]; then
    units=("${ALL_SERVICES[@]}")
fi

for unit in "${units[@]}"; do
    log "Stopping $unit"
    systemctl_if_present stop "$unit"
done
