#!/usr/bin/env bash
# Release steps run on the server after the code is in place (called by the GitHub deploy workflow).
# Usage: APP_DIR=/var/www/laraveltags deploy/scripts/deploy.sh
# shellcheck source=deploy/scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

cd "$LARAVEL_DIR"

[[ -f .env ]] || die "$LARAVEL_DIR/.env is missing. Run deploy/scripts/install.sh first."

log "Entering maintenance mode"
artisan down --retry=15 || true
trap 'artisan up || true' EXIT

log "Installing PHP dependencies"
as_app composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction --no-progress

if [[ ! -f public/build/manifest.json ]]; then
    if command -v npm >/dev/null; then
        log "Building front-end assets on the server"
        as_app npm ci --no-audit --no-fund
        as_app npm run build
    else
        die "public/build is missing and npm is not available. Build assets in CI."
    fi
fi

log "Running migrations"
artisan migrate --force

log "Refreshing caches"
artisan optimize:clear
artisan config:cache
artisan route:cache
artisan view:cache
artisan event:cache
artisan storage:link --force >/dev/null 2>&1 || true

log "Restarting workers"
artisan queue:restart

if [[ $EUID -eq 0 ]]; then
    systemctl reload "$FPM_SERVICE.service" || systemctl restart "$FPM_SERVICE.service"
    systemctl restart "${APP_SERVICES[@]}"
elif sudo -n true 2>/dev/null; then
    sudo systemctl reload "$FPM_SERVICE.service"
    sudo systemctl restart "${APP_SERVICES[@]}"
else
    warn "No root/sudo: PHP-FPM was not reloaded; queue workers restart via queue:restart."
fi

log "Deploy finished"
