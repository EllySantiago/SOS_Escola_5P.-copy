#!/usr/bin/env bash
set -euo pipefail

if [[ "${NODE_ENV:-}" == "production" ]]; then
  echo "Restauração bloqueada em NODE_ENV=production." >&2
  exit 1
fi

if [[ $# -ne 2 ]]; then
  echo "Uso: $0 <arquivo-backup.dump> <DATABASE_URL-alvo>" >&2
  exit 1
fi

backup_file="$1"
target_database="$2"

if [[ ! -f "$backup_file" ]]; then
  echo "Arquivo de backup não encontrado: $backup_file" >&2
  exit 1
fi

confirmation="${RESTORE_CONFIRMATION:-}"
if [[ -z "$confirmation" ]]; then
  echo "Confirmar restauração em banco local/descartável? Digite RESTORE:"
  read -r confirmation
fi
if [[ "$confirmation" != "RESTORE" ]]; then
  echo "Restauração cancelada." >&2
  exit 1
fi

if [[ "$target_database" == *"prod"* || "$target_database" == *"render"* || "$target_database" == *"supabase"* ]]; then
  echo "URL alvo parece apontar para ambiente externo; restauração bloqueada." >&2
  exit 1
fi

if command -v pg_restore >/dev/null 2>&1; then
  pg_restore --clean --if-exists --no-owner --no-privileges --dbname="$target_database" "$backup_file"
elif command -v docker >/dev/null 2>&1 && docker ps --format '{{.Names}}' | grep -qx 'sos-cidade-db'; then
  db_name="$(printf '%s' "$target_database" | sed -n 's#^.*/\([^?]*\).*#\1#p')"
  docker exec -i sos-cidade-db pg_restore --clean --if-exists --no-owner --no-privileges --username=postgres --dbname="$db_name" < "$backup_file"
else
  echo "pg_restore não disponível no host e container sos-cidade-db não está ativo." >&2
  exit 1
fi
