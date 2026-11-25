#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?Define DATABASE_URL (ver .env.example)}"

cd "$(dirname "$0")/.."

for migration in supabase/migrations/*.sql; do
  echo "→ Aplicando $migration"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$migration"
done

echo "OK · migraciones base aplicadas"
