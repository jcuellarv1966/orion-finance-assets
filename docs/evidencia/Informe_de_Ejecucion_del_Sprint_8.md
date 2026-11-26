# Informe de Ejecución del Sprint 8 — ORIÓN
**Versión:** 1.0 · **Fecha:** 25 de noviembre de 2026
**Sprint:** S8 · Firma, pagarés y soporte (semana 9)
**Casos de uso:** UC-07, UC-08, UC-11, UC-12 · **Procesos:** P-08 a P-10
**Entregable:** Cierre del MVP

> Estado: backlog S8 implementado, migración `0018` aplicada con pgTAP 7/7 e
> imagen `orion-web:v8` desplegada (`/api/health` → `sprint: S8`).

## 01. Objetivo y backlog
| ID | Ítem | Detalle | Estado |
|---|---|---|---|
| S8-01 | Consulta de pagarés | UC-07: `/extranet/pagares` con interés, retención y total | Completado |
| S8-02 | Firma de mandato | UC-08: `/extranet/documentos/firma` y API de firma | Completado |
| S8-03 | Tickets de soporte | UC-11: `/extranet/soporte` + `app.support_tickets` | Completado |
| S8-04 | Tesorería | UC-12: `/intranet/tesoreria` con vencimientos a 15 días | Completado |
| S8-05 | Reglas de negocio | Interés = principal × TEA; retención = 5%; sin botón de pago | Completado |

## 02. Base de datos y seguridad
- `app.support_tickets` con RLS: lectura e inserción del cliente por `client_id`; gestión completa de roles internos.
- Firma de mandato restringida al titular con `aal2`, actualizando `status`, `signed_at` y `document_url`.
- Auditoría: `mandate_sign` y `support_ticket_create` en `audit.audit_log`.

## 03. Verificación
| Control | Resultado |
|---|---|
| `npm run verify` | 74/74 pruebas, lint/tipos/build en verde |
| Migración en VPS | `0018` aplicada; pgTAP S8 7/7 |
| Despliegue | `orion-web:v8`; health `sprint: S8`; rutas privadas → 303; APIs → 401 sin sesión |

## 04. Pendientes
CRM (`CRM_API_URL`/`CRM_API_TOKEN`) y acciones del propietario (Google Secret, TOTP).

## 05. Avances S9 ejecutados
- **RLS de `app.notifications`**: verificada en el VPS (`notifications_client_read`, `notifications_staff_manage`, migración `0017`, pgTAP 8/8). Ya no está pendiente.
- **INT-05 · Extracto SAB**: implementado adaptador SFTP/HTTP (`lib/integrations/sab.ts`), endpoint `POST /api/intranet/sab/sync` y cron 07:30. Desplegado en `orion-web:v9`. Sin credenciales `SAB_*` el job omite la descarga con mensaje (`omitido: true`) y la importación manual por CSV sigue activa. Para activarlo: configurar `SAB_API_URL`/`SAB_API_TOKEN` (modo API) o `SAB_HOST`/`SAB_PORT`/`SAB_USER`/`SAB_PASSWORD` (o `SAB_PRIVATE_KEY`) y `SAB_REMOTE_PATH` (modo SFTP) en `.env.local` del VPS.
- `npm run verify`: 79/79 pruebas; build con `ssh2` como paquete externo del servidor.
