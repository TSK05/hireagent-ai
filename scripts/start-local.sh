#!/bin/bash
# Run in one dedicated terminal; stop with Control+C.
set -euo pipefail
umask 077
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
[[ -f .env ]] || { echo "Missing root .env; keep your existing database settings."; exit 1; }
for tool in mvn node npm pg_isready lsof openssl; do command -v "$tool" >/dev/null || { echo "Missing command: $tool"; exit 1; }; done
[[ -d frontend/node_modules ]] || { echo "Run npm install inside frontend first."; exit 1; }
for port in 5173 8080 8081; do
 if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then echo "Port $port already occupied. Stop the existing service first; no process was killed."; exit 1; fi
done
if ! pg_isready -h 127.0.0.1 -p 5432 >/dev/null; then
 if [[ "$(uname)" == Darwin ]]; then open -a Postgres || true; fi
 for i in $(seq 1 30); do pg_isready -h 127.0.0.1 -p 5432 >/dev/null && break; sleep 1; done
fi
pg_isready -h 127.0.0.1 -p 5432 >/dev/null || { echo "Start PostgreSQL in Postgres.app, then retry."; exit 1; }
# Separate process groups for only the services launched by this script.
set -m
pids=()
cleanup(){ trap - EXIT INT TERM; for pid in "${pids[@]}"; do kill -TERM -- "-$pid" 2>/dev/null || true; done; wait || true; }
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
logs="$HOME/.hireagent/logs"
mkdir -p "$logs"; chmod 700 "$logs"
bash "$root/scripts/start-ai.sh" > "$logs/ai.log" 2>&1 & pids+=("$!")
( set -a; source "$root/.env"; set +a; cd "$root/backend"; exec mvn spring-boot:run ) > "$logs/backend.log" 2>&1 & pids+=("$!")
( cd "$root/frontend"; exec npm run dev ) > "$logs/frontend.log" 2>&1 & pids+=("$!")
echo "Starting services. Open http://localhost:5173/ once ready."
echo "Private logs: $logs . Press Control+C here to stop only these services. PostgreSQL remains running."
while true; do
 for pid in "${pids[@]}"; do
  if ! kill -0 "$pid" 2>/dev/null; then echo "A service exited. Check logs under $logs. Stopping the other services started here."; exit 1; fi
 done
 sleep 2
done
