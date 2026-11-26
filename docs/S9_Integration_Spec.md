# ORIÓN · Especificación de integraciones del Sprint 9

**Versión:** 1.0 · **Fecha:** 25 de noviembre de 2026
**Alcance:** INT-03 (ERP), INT-04 (SUNAT) y gobernanza P-11
**Estado:** adaptadores e endpoints implementados en modo **preparado**; sin credenciales externas los eventos permanecen en `app.notification_outbox` y se reintentan con backoff.
**Contrato OpenAPI:** `docs/openapi/s9-integrations.yaml`

## 1. Sobre común de eventos (P-11)

Toda integración nueva usa el mismo sobre:

```json
{
  "event_id": "uuid",
  "type": "erp.sync | sunat.invoice",
  "occurred_at": "2026-11-25T10:15:00Z",
  "source": "orion:intranet",
  "correlation_id": "corr-8f21",
  "data": {}
}
```

- `x-idempotency-key` = `sha256(event_id|destino)`; el CRM conserva su clave `sha256(event_id|email)`.
- `x-correlation-id` se toma de la cabecera HTTP o se genera como UUID.
- Errores: `{ "ok": false, "code": "...", "message": "...", "correlation_id": "..." }`.
- Reintentos: 5 intentos con backoff exponencial; tras agotarlos, `status = failed` sin perder el evento.
- Auditabilidad: `audit.audit_log` registró `erp.enqueue` / `sunat.enqueue` con la correlación.

## 2. INT-03 · ERP

| Aspecto | Definición |
|---|---|
| Envío | REST JSON a `ERP_API_URL` con `Authorization: Bearer <ERP_API_TOKEN>` |
| Flujos | `cliente.maestro`, `comision.devengada`, `asiento.contable`, `activo.depreciacion`, `pagare.operacion` |
| Frecuencia | Semanal (maestro), mensual (comisiones, asientos, activos) y por operación (pagarés) |
| Control | Validación de duplicados por RUC; asientos requieren aprobación del Administrador |
| Endpoint de encolado | `POST /api/intranet/integraciones/erp` · roles `admin`/`operations` + `aal2` |
| Seguridad | Token de servicio; nunca credenciales de base de datos |

Ejemplo de solicitud:

```json
{
  "flujo": "comision.devengada",
  "entity_id": "CLI-1",
  "datos": { "periodo": "2026-11", "monto": 1500, "ruc": "20600000001" }
}
```

## 3. INT-04 · SUNAT

| Aspecto | Definición |
|---|---|
| Envío | REST JSON a `SUNAT_API_URL` con `Authorization: Bearer <SUNAT_API_TOKEN>` y `SUNAT_RUC` |
| Procesos | Emisión de comprobantes por comisiones, retención informativa PDT 0617 (5%), conciliación tributaria mensual |
| Control | `aprobado: true` obligatorio (Administrador); sin pasarela de pago ni captación pública |
| Endpoint de encolado | `POST /api/intranet/integraciones/sunat` · roles `admin`/`compliance` + `aal2` |
| Regla | `retencion = round(interes_bruto * 0.05, 2)` |

Ejemplo de solicitud:

```json
{
  "tipo": "factura",
  "cliente_id": "CLI-1",
  "descripcion": "Comisión de gestión noviembre",
  "monto": 1000,
  "fecha": "2026-11-25",
  "aprobado": true
}
```

## 4. Configuración en el VPS

```dotenv
ERP_API_URL=https://...
ERP_API_TOKEN=...
SUNAT_API_URL=https://...
SUNAT_API_TOKEN=...
SUNAT_RUC=20600000001
```

Variables solo en servidor; nunca con prefijo `NEXT_PUBLIC_`. Tras cambiarlas, recrear `orion-web` (ver `S3_Despliegue_VPS.md` §3).

## 5. Criterios de aceptación

1. Con credenciales configuradas, `POST /api/integrations/dispatch` con `CRON_SECRET` marca los eventos `erp_sync` y `sunat_invoice` como `sent`.
2. Repetir el mismo `event_id` y destino no crea un segundo registro en el sistema externo.
3. Un comprobante sin `aprobado: true` responde `400 approval_required` y no se encola.
4. Sin credenciales, los mensajes permanecen en `pending` y se reintentan sin perder la solicitud.
5. La firma del webhook CRM y la RLS de `notifications` se mantienen sin cambios.
