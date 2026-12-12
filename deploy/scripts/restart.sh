#!/usr/bin/env bash
# Restart the application: reload PHP-FPM and nginx, restart the queue worker and scheduler.
# shellcheck source=deploy/scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
require_root

systemctl_if_present reload "$FPM_SERVICE.service"
nginx -t && systemctl_if_present reload nginx.service
for unit in "${APP_SERVICES[@]}"; do
    systemctl_if_present restart "$unit"
done
"$SCRIPT_DIR/status.sh"
