#!/bin/bash
set -euo pipefail
umask 077
key="$HOME/.hireagent/ai.key"
bin="$HOME/AI/llama.cpp/build/bin/llama-server"
model="$HOME/AI/models/qwen2.5-0.5b-instruct-q4_k_m.gguf"
[[ -x "$bin" && -f "$model" ]] || { echo "Local llama-server or model is missing."; exit 1; }
mkdir -p "$HOME/.hireagent"
chmod 700 "$HOME/.hireagent"
if [[ ! -e "$key" ]]; then
 (set -o noclobber; openssl rand -hex 32 > "$key")
fi
[[ -f "$key" && ! -L "$key" ]] || { echo "Unexpected key file type."; exit 1; }
chmod 600 "$key"
grep -Eq '^[a-f0-9]{64}$' "$key" || { echo "Invalid key file. Check setup."; exit 1; }
if lsof -nP -iTCP:8081 -sTCP:LISTEN >/dev/null 2>&1; then echo "Port 8081 is occupied. Stop the previous AI server first."; exit 1; fi
echo "Starting authenticated local AI on 127.0.0.1:8081."
exec "$bin" -m "$model" --host 127.0.0.1 --port 8081 -c 4096 -t 2 -np 1 -ngl 0 --api-key-file "$key" --cors-origins localhost --no-cors-credentials --no-ui --no-cache-prompt
