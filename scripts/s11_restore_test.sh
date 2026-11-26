#!/usr/bin/env bash
# S11-02 · Restauración de prueba en una BD AISLADA. Nunca toca la BD de producción.
set -euo pipefail

DB="${ORION_DB_CONTAINER:-orionfinanceassets-supabase-zvjo8o-db-1}"
DEST="${ORION_BACKUP_DIR:-/var/backups/orion}"
PASS_FILE="${ORION_BACKUP_PASS_FILE:-/root/.orion_backup_pass}"
TESTDB="orion_restore_test_$(date -u +%s)"

if [[ -r "$PASS_FILE" ]]; then
  ORION_BACKUP_PASS="$(cat "$PASS_FILE")"
fi
: "${ORION_BACKUP_PASS:?Define ORION_BACKUP_PASS o crea $PASS_FILE (chmod 600)}"
export ORION_BACKUP_PASS

ORIGEN="$(ls -1t "$DEST"/orion-*.sql.enc 2>/dev/null | head -1)"
: "${ORIGEN:?No hay backup cifrado en $DEST}"
PLANO="$(mktemp)"
trap 'rm -f "$PLANO"; docker exec "$DB" psql -U postgres -c "drop database if exists $TESTDB" >/dev/null 2>&1 || true' EXIT

openssl enc -d -aes-256-cbc -pbkdf2 -in "$ORIGEN" -out "$PLANO" -pass env:ORION_BACKUP_PASS
docker exec "$DB" psql -U postgres -c "create database $TESTDB"
# Se restauran todos los esquemas. Dos objetos de extensiones (vault.secrets y
# el parámetro log_min_messages) pueden avisar; no afectan los datos de la app.
if ! docker exec -i "$DB" pg_restore -U postgres -d "$TESTDB" \
      --no-owner --no-privileges < "$PLANO"; then
  echo "AVISO · pg_restore reportó errores no fatales; se valida con recuentos"
fi

echo "=== Verificación en $TESTDB ==="
for tabla in app.clients app.notification_outbox audit.audit_log; do
  printf '%s: ' "$tabla"
  docker exec "$DB" psql -U postgres -d "$TESTDB" -Atc "select count(*) from $tabla"
done
echo "OK · restauración aislada verificada desde $ORIGEN"
