#!/usr/bin/env bash
# Start the Tagwell admin locally: installs what is missing, builds the React assets and
# runs "php artisan serve" in the background. Usage: scripts/dev-start.sh  (PORT=8077 by default)
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="$ROOT/admin"
HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-8077}"
PID_FILE="$APP/storage/logs/dev-server.pid"
LOG_FILE="$APP/storage/logs/dev-server.log"

cd "$APP"

if [[ -f "$PID_FILE" ]] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
    echo "Already running (pid $(cat "$PID_FILE")): http://$HOST:$PORT"
    exit 0
fi

if (exec 3<>"/dev/tcp/$HOST/$PORT") 2>/dev/null; then
    echo "Port $PORT is already in use. Try: PORT=8078 $0" >&2
    exit 1
fi

[[ -d vendor ]] || composer install --no-interaction
[[ -f .env ]] || cp .env.example .env
grep -q '^APP_KEY=base64:' .env || php artisan key:generate
fresh=0
if [[ ! -f database/database.sqlite ]]; then
    touch database/database.sqlite
    fresh=1
fi

php artisan migrate --force
if [[ $fresh -eq 1 ]]; then
    php artisan db:seed --force
fi

[[ -d node_modules ]] || npm ci
npm run build

APP_URL="http://$HOST:$PORT" SANCTUM_STATEFUL_DOMAINS="$HOST:$PORT,localhost:$PORT" \
    nohup php artisan serve --host="$HOST" --port="$PORT" >"$LOG_FILE" 2>&1 &
echo $! >"$PID_FILE"

for _ in $(seq 1 20); do
    if (exec 3<>"/dev/tcp/$HOST/$PORT") 2>/dev/null; then
        echo "Tagwell is running: http://$HOST:$PORT  (login: admin@example.com / password)"
        echo "Stop it with: $ROOT/scripts/dev-stop.sh"
        exit 0
    fi
    sleep 0.5
done

echo "The server did not come up; see $LOG_FILE" >&2
exit 1
