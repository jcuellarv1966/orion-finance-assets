#!/usr/bin/env bash
# Levanta un Postgres temporal (sin Docker) para validar las migraciones en local.
# En el VPS se usa el servicio `db` de docker-compose.yml en su lugar.
set -euo pipefail

# initdb exige una configuración regional POSIX en macOS.
export LANG="${LANG:-C}"
export LC_ALL="${LC_ALL:-C}"

TMP_ROOT="${TMPDIR:-/private/var/folders/7k/npsk0_q560l63ynt25vblq2c0000gn/T}/orion-s0"
PORT="${PGPORT_LOCAL:-54322}"
mkdir -p "$TMP_ROOT"
DATA="$TMP_ROOT/data"
LOG="$TMP_ROOT/postgres.log"

cleanup() {
  if pg_isready -h 127.0.0.1 -p "$PORT" >/dev/null 2>&1; then
    pg_ctl -D "$DATA" -m fast stop >/dev/null
  fi
}
trap cleanup EXIT

if [ ! -d "$DATA" ]; then
  initdb -D "$DATA" -U postgres -A trust --no-instructions >/dev/null
fi

if ! pg_isready -h 127.0.0.1 -p "$PORT" >/dev/null 2>&1; then
  pg_ctl -D "$DATA" -o "-p $PORT -h 127.0.0.1" -l "$LOG" start >/dev/null
fi

for _ in $(seq 1 30); do
  pg_isready -h 127.0.0.1 -p "$PORT" >/dev/null 2>&1 && break
  sleep 1
done

export DATABASE_URL="postgresql://postgres@127.0.0.1:$PORT/postgres"

# Postgres vanilla no trae el esquema `auth` de Supabase; el stub permite
# aplicar todas las migraciones (incluidas las que referencian auth.users).
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$(dirname "$0")/local_auth_stub.sql"

bash "$(dirname "$0")/db-test.sh"
