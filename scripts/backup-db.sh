#!/bin/bash
set -euo pipefail
umask 077
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
[[ -f .env ]] || { echo "Missing .env"; exit 1; }
set -a; source .env; set +a
: "${POSTGRES_PASSWORD:?Database password missing}"
for tool in pg_dump pg_restore; do command -v "$tool" >/dev/null || { echo "Missing command: $tool"; exit 1; }; done
dir="$HOME/.hireagent/backups"
mkdir -p "$dir"; chmod 700 "$dir"
stamp="$(date +%Y%m%d-%H%M%S)"
tmp="$(mktemp "$dir/backup.XXXXXXXX")"
trap 'rm -f "$tmp"' EXIT
PGPASSWORD="$POSTGRES_PASSWORD" pg_dump --no-password -h 127.0.0.1 -p 5432 -U "${POSTGRES_USER:-hireagent}" -d "${POSTGRES_DB:-hireagent}" -Fc -f "$tmp"
pg_restore --list "$tmp" >/dev/null
dest="$dir/hireagent-$stamp-$$.dump"
mv "$tmp" "$dest"
echo "Backup created and archive catalog checked: $dest"
echo "This contains private application data. Keep it outside GitHub. No restore was performed."
