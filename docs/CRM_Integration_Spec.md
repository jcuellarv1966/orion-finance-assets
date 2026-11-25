# ORIÓN · Especificación de integración CRM (INT-02)

**Versión:** 1.0 · **Fecha:** 25 de noviembre de 2026
**Alcance:** CRM interno o de otro proveedor. Supabase es la fuente de verdad; el CRM se sincroniza, no duplica expedientes.

## 1. Lo que entrega el equipo del CRM

| Dato | Descripción |
|---|---|
| `CRM_API_URL` | URL HTTPS de un endpoint que acepte `POST` JSON con el contrato de la sección 2. Debe responder `2xx` cuando el registro se acepta. |
| `CRM_API_TOKEN` | Token de servicio/cuenta técnica con permisos mínimos para crear o actualizar contactos y eventos. No debe ser un token de usuario ni compartirse con el navegador. |
| Registro del webhook | Configurar el envío de eventos a la URL de la sección 3 con firma HMAC-SHA256. |

ORIÓN ya generó `CRM_WEBHOOK_SECRET`; se entrega al equipo del CRM por canal seguro. No debe versionarse ni enviarse por correo.

## 2. Salida ORIÓN → CRM

```http
POST <CRM_API_URL>
Authorization: Bearer <CRM_API_TOKEN>
Content-Type: application/json
x-idempotency-key: <sha256 de "event_id|email">
```

```json
{
  "source": "orion-seminarios",
  "event_id": "uuid del seminario",
  "full_name": "Nombre del inscrito",
  "email": "correo@ejemplo.com",
  "status": "confirmed",
  "consent": true
}
```

- `status` puede ser `confirmed` o `waitlist` (aforo atómico en ORIÓN).
- `x-idempotency-key` es determinista: `sha256(event_id + "|" + email normalizado)`. El CRM debe tratar repetidos como éxito, sin duplicar el contacto.
- Timeout de ORIÓN: 10 segundos. Si el CRM responde distinto de `2xx`, el mensaje queda en `app.notification_outbox` y se reintenta con backoff (hasta 5 intentos; el worker corre cada 15 minutos).
- No se envían datos patrimoniales ni campos fuera del contrato.

## 3. Entrada CRM → ORIÓN (webhook)

```http
POST https://orion-web-0db515-62-72-8-25.sslip.io/api/crm/webhook
Content-Type: application/json
x-orion-signature: <hex de HMAC-SHA256 del cuerpo crudo>
x-crm-event: <tipo de evento>
```

- La firma se calcula sobre el **cuerpo crudo exacto**, con `CRM_WEBHOOK_SECRET` como clave:
  `hex(HMAC_SHA256(secret, body))`. Se acepta el prefijo `sha256=`.
- Respuestas de ORIÓN:
  - `200 {"ok":true}` — evento almacenado en `app.crm_webhook_events`.
  - `401` — firma ausente o inválida.
  - `400` — cuerpo JSON no válido.
  - `502` — error al almacenar el evento.
- `x-crm-event` se trunca a 80 caracteres; si se omite, se registra `crm.update`.

## 4. Reglas de negocio y seguridad

- Un cliente no puede pasar a «activo» sin KYC aprobado en la intranet (RN-01).
- Se permiten cambios acotados de etapa, notas de reunión y propósitos de contacto.
- **No** se importan listas masivas ni se ejecutan campañas automatizadas de oferta pública.
- Solo HTTPS. El token de salida y el secreto del webhook se almacenan únicamente en el VPS; nunca con prefijo `NEXT_PUBLIC_`.
- Rotación: ante fuga de credenciales, rotar token y secreto y actualizar ambos lados.

## 5. Criterios de aceptación para la prueba

1. Con `CRM_API_URL` y `CRM_API_TOKEN` configurados, ejecutar `POST /api/integrations/dispatch` con `CRON_SECRET`: los mensajes `crm_registration` pasan a `status = sent`.
2. Enviar un webhook de prueba con firma válida → `200` y una fila en `app.crm_webhook_events`.
3. Enviar el mismo webhook con firma inválida → `401` y **ninguna** fila nueva.
4. Repetir el mismo registro de inscripción: el CRM no crea un segundo contacto (idempotencia).
5. Sin credenciales, los mensajes permanecen en la cola y se reintentan sin perder la inscripción.

## 6. Configuración en ORIÓN

Variables en `.env.local` del VPS:

```dotenv
CRM_API_URL=https://...       # la entrega el CRM
CRM_API_TOKEN=...             # la entrega el CRM (solo servidor)
CRM_WEBHOOK_SECRET=...        # ya generado por ORIÓN; compartir con el CRM
CRON_SECRET=...               # ya configurado; protege el worker
```

Tras cambiarlas, recrear el contenedor `orion-web` (ver `docs/S3_Despliegue_VPS.md` §2).
