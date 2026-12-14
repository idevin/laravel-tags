#!/usr/bin/env bash
# Shared helpers for the LaravelTags ops scripts. Source it, do not run it.

set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_DIR="$(dirname "$SCRIPT_DIR")"
REPO_DIR="$(dirname "$DEPLOY_DIR")"

if [[ -f "$DEPLOY_DIR/config.env" ]]; then
    # shellcheck source=/dev/null
    source "$DEPLOY_DIR/config.env"
fi

APP_NAME="${APP_NAME:-laraveltags}"
APP_DIR="${APP_DIR:-$REPO_DIR}"
APP_USER="${APP_USER:-www-data}"
APP_GROUP="${APP_GROUP:-$APP_USER}"
DOMAIN="${DOMAIN:-localhost}"
PHP_VERSION="${PHP_VERSION:-8.4}"
ENABLE_TLS="${ENABLE_TLS:-0}"
LARAVEL_DIR="$APP_DIR/admin"
PHP_BIN="$(command -v "php$PHP_VERSION" || command -v php || echo /usr/bin/php)"
FPM_SERVICE="php$PHP_VERSION-fpm"
FPM_SOCKET="/run/php/$APP_NAME.sock"
APP_SERVICES=("$APP_NAME-queue.service" "$APP_NAME-scheduler.timer")
# shellcheck disable=SC2034 # read by the scripts that source this file
ALL_SERVICES=(nginx.service "$FPM_SERVICE.service" "${APP_SERVICES[@]}")

export APP_NAME APP_DIR APP_USER APP_GROUP DOMAIN PHP_VERSION LARAVEL_DIR PHP_BIN FPM_SERVICE FPM_SOCKET

log() { printf '\033[1;31m==>\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m!!\033[0m %s\n' "$*" >&2; }
die() { printf '\033[1;31mxx\033[0m %s\n' "$*" >&2; exit 1; }

require_root() {
    [[ $EUID -eq 0 ]] || die "Run this script as root (sudo $0)."
}

# Run a command as the application user (no-op wrapper when already that user).
as_app() {
    if [[ "$(id -un)" == "$APP_USER" ]]; then
        "$@"
    else
        sudo -u "$APP_USER" -H "$@"
    fi
}

artisan() {
    as_app "$PHP_BIN" "$LARAVEL_DIR/artisan" "$@"
}

# Render a template, replacing @KEY@ placeholders with exported variables.
render() {
    local template="$1" target="$2" tmp
    tmp="$(mktemp)"
    sed -e "s|@APP_NAME@|$APP_NAME|g" \
        -e "s|@APP_DIR@|$APP_DIR|g" \
        -e "s|@LARAVEL_DIR@|$LARAVEL_DIR|g" \
        -e "s|@APP_USER@|$APP_USER|g" \
        -e "s|@APP_GROUP@|$APP_GROUP|g" \
        -e "s|@DOMAIN@|$DOMAIN|g" \
        -e "s|@PHP_BIN@|$PHP_BIN|g" \
        -e "s|@FPM_SOCKET@|$FPM_SOCKET|g" \
        "$template" > "$tmp"
    if [[ -f "$target" ]] && cmp -s "$tmp" "$target"; then
        rm -f "$tmp"
        return 1
    fi
    install -m 0644 "$tmp" "$target"
    rm -f "$tmp"
    log "Wrote $target"
}

systemctl_if_present() {
    local action="$1" unit="$2"
    if systemctl list-unit-files "$unit" --no-legend 2>/dev/null | grep -q .; then
        systemctl "$action" "$unit"
    else
        warn "$unit is not installed; skipping $action."
    fi
}
