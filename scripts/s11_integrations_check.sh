#!/usr/bin/env bash
# S11-04 · Comprobación previa de credenciales y criterios de integración (en el VPS).
set -uo pipefail

ENV_FILE="${ORION_WEB_ENV:-/tmp/orion-web.env}"
BASE="${ORION_BASE_URL:-https://orion-web-0db515-62-72-8-25.sslip.io}"

REQUERIDAS=(
  CRM_API_URL CRM_API_TOKEN CRM_WEBHOOK_SECRET
  SAB_HOST SAB_USER SAB_PASSWORD
  ERP_API_URL ERP_API_TOKEN
  SUNAT_API_URL SUNAT_API_TOKEN SUNAT_RUC
)

faltan=()
for var in "${REQUERIDAS[@]}"; do
  valor="$(grep -m1 "^${var}=" "$ENV_FILE" 2>/dev/null | cut -d= -f2-)"
  [[ -n "$valor" && "$valor" != "pending" ]] || faltan+=("$var")
done

if (( ${#faltan[@]} > 0 )); then
  printf '{"estado":"BLOQUEADO","faltan":['
  printf '"%s",' "${faltan[@]}" | sed 's/,$//'
  printf '],"accion":"inyectar credenciales, recrear orion-web y ejecutar los 5 criterios de docs/S9_Integration_Spec.md"}\n'
  exit 2
fi

printf '{"estado":"LISTO","base":"%s","criterios":[' "$BASE"
printf '"%s",' \
  "POST /api/intranet/integraciones/erp" \
  "POST /api/intranet/integraciones/sunat" \
  "POST /api/integrations/dispatch" \
  "POST /api/crm/webhook" \
  "GET /api/health" | sed 's/,$//'
printf ']}\n'
