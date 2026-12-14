#!/usr/bin/env bash
# Stop the local server started by scripts/dev-start.sh.
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PID_FILE="$ROOT/admin/storage/logs/dev-server.pid"

if [[ ! -f "$PID_FILE" ]]; then
    echo "Not running (no pid file)."
    exit 0
fi

pid="$(cat "$PID_FILE")"
if kill -0 "$pid" 2>/dev/null; then
    # artisan serve spawns a PHP built-in server child; stop the whole group.
    pkill -TERM -P "$pid" 2>/dev/null || true
    kill -TERM "$pid"
    echo "Stopped (pid $pid)."
else
    echo "Process $pid was not running."
fi
rm -f "$PID_FILE"
