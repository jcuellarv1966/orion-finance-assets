#!/usr/bin/env bash
# S11-01 · Centraliza eventos de auditoría/outbox y alerta si hay fallos.
set -euo pipefail

DB="${ORION_DB_CONTAINER:-orionfinanceassets-supabase-zvjo8o-db-1}"
LOG="${ORION_ALERT_LOG:-/var/log/orion/alerts.log}"
WEBHOOK_FILE="${ORION_ALERT_WEBHOOK_FILE:-/root/.orion_alert_webhook}"
TS="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

mkdir -p "$(dirname "$LOG")"
JSON="$(docker exec "$DB" psql -U postgres -Atc "select json_build_object('ts', '$TS', 'outbox_failed', (select count(*) from app.notification_outbox where status = 'failed'), 'outbox_pending', (select count(*) from app.notification_outbox where status = 'pending'), 'audit_5m', (select count(*) from audit.audit_log where occurred_at > now() - interval '5 minutes'))::text")"

echo "$JSON" >> "$LOG"

FALLOS="$(echo "$JSON" | sed -n 's/.*"outbox_failed" : \([0-9]*\).*/\1/p')"
if [[ "${FALLOS:-0}" -gt 0 && -r "$WEBHOOK_FILE" ]]; then
  curl -fsS -X POST -H 'Content-Type: application/json' \
    -d "$JSON" "$(cat "$WEBHOOK_FILE")" >/dev/null 2>&1 || true
fi

echo "$JSON"
