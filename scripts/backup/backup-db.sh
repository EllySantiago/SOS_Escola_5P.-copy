#!/usr/bin/env bash
set -euo pipefail

DATABASE_URL="${DATABASE_URL:-}"
OUTPUT_DIR="${BACKUP_DIR:-backups}"

if [[ -z "$DATABASE_URL" ]]; then
  echo "DATABASE_URL não configurada." >&2
  exit 1
fi

mkdir -p "$OUTPUT_DIR"
timestamp="$(date -u +"%Y%m%dT%H%M%SZ")"
output="$OUTPUT_DIR/sos-cidade-${timestamp}.dump"

if [[ -e "$output" ]]; then
  echo "O arquivo de destino já existe: $output" >&2
  exit 1
fi

if command -v pg_dump >/dev/null 2>&1; then
  pg_dump --format=custom --no-owner --no-privileges --file="$output" "$DATABASE_URL"
elif command -v docker >/dev/null 2>&1 && docker ps --format '{{.Names}}' | grep -qx 'sos-cidade-db'; then
  db_name="$(printf '%s' "$DATABASE_URL" | sed -n 's#^.*/\([^?]*\).*#\1#p')"
  docker exec sos-cidade-db pg_dump --format=custom --no-owner --no-privileges --username=postgres --dbname="$db_name" > "$output"
else
  echo "pg_dump não disponível no host e container sos-cidade-db não está ativo." >&2
  rm -f "$output"
  exit 1
fi

echo "$output"
