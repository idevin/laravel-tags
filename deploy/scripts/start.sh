#!/usr/bin/env bash
# Start every production service: PHP-FPM, nginx, queue worker and scheduler.
# shellcheck source=deploy/scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
require_root

for unit in "${ALL_SERVICES[@]}"; do
    log "Starting $unit"
    systemctl_if_present start "$unit"
done
"$SCRIPT_DIR/status.sh"
