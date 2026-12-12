#!/usr/bin/env bash
# One-time (and re-runnable) server setup: packages, PHP-FPM pool, systemd units, nginx site, .env.
# Usage: sudo deploy/scripts/install.sh [--with-packages]
# shellcheck source=deploy/scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

require_root

if [[ "${1:-}" == "--with-packages" ]]; then
    log "Installing system packages"
    apt-get update -q
    DEBIAN_FRONTEND=noninteractive apt-get install -y -q nginx composer unzip rsync \
        "php$PHP_VERSION-fpm" "php$PHP_VERSION-cli" "php$PHP_VERSION-mbstring" "php$PHP_VERSION-xml" \
        "php$PHP_VERSION-sqlite3" "php$PHP_VERSION-mysql" "php$PHP_VERSION-curl" "php$PHP_VERSION-intl" \
        "php$PHP_VERSION-zip" "php$PHP_VERSION-bcmath"
fi

command -v nginx >/dev/null || die "nginx is not installed (rerun with --with-packages)."
[[ -x "$PHP_BIN" ]] || die "PHP $PHP_VERSION is not installed (rerun with --with-packages)."
[[ -f "$LARAVEL_DIR/artisan" ]] || die "No Laravel app at $LARAVEL_DIR. Deploy the code first or set APP_DIR."

id -u "$APP_USER" >/dev/null 2>&1 || die "User $APP_USER does not exist."

log "Preparing writable directories"
install -d -o "$APP_USER" -g "$APP_GROUP" -m 0775 \
    "$LARAVEL_DIR/storage" "$LARAVEL_DIR/storage/logs" "$LARAVEL_DIR/storage/app" \
    "$LARAVEL_DIR/storage/framework/cache" "$LARAVEL_DIR/storage/framework/sessions" \
    "$LARAVEL_DIR/storage/framework/views" "$LARAVEL_DIR/bootstrap/cache"

if [[ ! -f "$LARAVEL_DIR/.env" ]]; then
    log "Creating .env from .env.production.example (edit it before going live)"
    install -o "$APP_USER" -g "$APP_GROUP" -m 0640 "$LARAVEL_DIR/.env.production.example" "$LARAVEL_DIR/.env"
fi
if ! grep -q '^APP_KEY=base64:' "$LARAVEL_DIR/.env"; then
    artisan key:generate --force
fi

log "Installing PHP-FPM pool"
pool_changed=0
render "$DEPLOY_DIR/php-fpm/pool.conf" "/etc/php/$PHP_VERSION/fpm/pool.d/$APP_NAME.conf" && pool_changed=1

log "Installing systemd units"
units_changed=0
for unit in queue.service scheduler.service scheduler.timer; do
    render "$DEPLOY_DIR/systemd/$unit" "/etc/systemd/system/$APP_NAME-$unit" && units_changed=1
done
if [[ $units_changed -eq 1 ]]; then
    systemctl daemon-reload
fi

log "Installing nginx site"
site_template="$DEPLOY_DIR/nginx/site.conf"
if [[ "$ENABLE_TLS" == "1" ]]; then
    site_template="$DEPLOY_DIR/nginx/site-tls.conf"
fi
render "$DEPLOY_DIR/nginx/snippets.conf" "/etc/nginx/snippets/$APP_NAME-common.conf" || true
render "$site_template" "/etc/nginx/sites-available/$APP_NAME.conf" || true
ln -sfn "/etc/nginx/sites-available/$APP_NAME.conf" "/etc/nginx/sites-enabled/$APP_NAME.conf"
nginx -t

systemctl enable "$FPM_SERVICE.service" nginx.service "${APP_SERVICES[@]}" >/dev/null
if [[ $pool_changed -eq 1 ]]; then
    systemctl restart "$FPM_SERVICE.service"
fi

log "Install finished. Next: edit $LARAVEL_DIR/.env, then run deploy/scripts/deploy.sh and deploy/scripts/start.sh"
