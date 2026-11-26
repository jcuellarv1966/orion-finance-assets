#!/usr/bin/env bash
# S11-02 · Backup cifrado de Postgres (se ejecuta en el VPS).
set -euo pipefail

DB="${ORION_DB_CONTAINER:-orionfinanceassets-supabase-zvjo8o-db-1}"
DEST="${ORION_BACKUP_DIR:-/var/backups/orion}"
PASS_FILE="${ORION_BACKUP_PASS_FILE:-/root/.orion_backup_pass}"
RETENCION_DIAS="${ORION_BACKUP_RETENTION:-7}"

if [[ -r "$PASS_FILE" ]]; then
  ORION_BACKUP_PASS="$(cat "$PASS_FILE")"
fi
: "${ORION_BACKUP_PASS:?Define ORION_BACKUP_PASS o crea $PASS_FILE (chmod 600)}"
export ORION_BACKUP_PASS

mkdir -p "$DEST"
FECHA="$(date -u +%Y%m%dT%H%M%SZ)"
TEMP="$(mktemp)"
ARCHIVO="$DEST/orion-$FECHA.sql.enc"

docker exec "$DB" pg_dump -U postgres -Fc postgres > "$TEMP"
openssl enc -aes-256-cbc -pbkdf2 -salt -in "$TEMP" -out "$ARCHIVO" -pass env:ORION_BACKUP_PASS
rm -f "$TEMP"
chmod 600 "$ARCHIVO"

find "$DEST" -maxdepth 1 -name 'orion-*.sql.enc' -mtime "+$RETENCION_DIAS" -delete
echo "OK · $ARCHIVO ($(du -h "$ARCHIVO" | cut -f1))"
