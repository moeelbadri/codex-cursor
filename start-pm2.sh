#!/usr/bin/env bash
# Persistent start for codex-cursor on port 4141 (matches prior manual runs).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="${CODEX_CURSOR_ENV:-/root/.config/codex-cursor.env}"
if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi
HOST="${CODEX_SUB_HOST:-0.0.0.0}"
PORT="${CODEX_SUB_PORT:-4141}"
API_KEY="${CODEX_SUB_API_KEY:?Set CODEX_SUB_API_KEY in $ENV_FILE}"
exec /usr/local/bin/bun run "$ROOT/src/index.ts" --host "$HOST" --port "$PORT" --api-key "$API_KEY"
