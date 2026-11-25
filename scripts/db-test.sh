#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?Define DATABASE_URL (ver .env.example)}"

cd "$(dirname "$0")/.."
bash scripts/db-apply.sh
echo "→ Verificando invariantes SQL"
for archivo in tests/sql/*_assert.sql; do
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$archivo"
done
echo "OK · pruebas SQL de cimientos, identidad, S2 y S4 en verde"
