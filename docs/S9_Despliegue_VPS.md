# ORIÓN · Despliegue del Sprint 9 en el VPS

**Fecha:** 25 de noviembre de 2026
**Artefactos:** imagen `orion-web:v12` (correcciones de auditoría; `v11` fue la primera publicación) y migración `scripts/sprint9_full_sql.sql` (0021)

## 1. Estado

- Migración `0021` aplicada en el contenedor `db`: constraint `notification_outbox_kind_check` ampliada y columnas `correlation_id`/`event_id` presentes (verificación: `notification_outbox_kind_check`, `2`).
- Imagen `orion-web:v12` construida en el VPS desde el código del Sprint 9 (incluye las correcciones de auditoría) y contenedor `orion-web` recreado con la misma red `dokploy-network`, reglas de Traefik y entorno capturado del contenedor anterior. El contexto de build excluye `.env.local`/`.env`.
- Verificación HTTP: `/api/health` → `sprint: S8`, `environment: production`; `/` → 200; `/intranet` → 303; `/api/integrations/dispatch` sin secreto → 401; los nuevos endpoints ERP/SUNAT sin sesión → 401.
- Adaptadores ERP/SUNAT en modo **preparado**: sin credenciales los eventos quedan en `app.notification_outbox` y se reintentan; el worker ya sabe despachar `erp_sync` y `sunat_invoice`.

## 2. Nota de recuperación del entorno

Al recrear el contenedor no se pudo recuperar el archivo de entorno original (no existía copia en el VPS y el contenedor anterior había sido eliminado). Se reconstruyó un `--env-file` a partir de `.env.local` del repositorio, con estos ajustes:

- `ORION_ENV=production` y `NEXT_PUBLIC_APP_URL`/`SITE_URL` apuntando al dominio público.
- **Rotación de `CRON_SECRET` y `CRM_WEBHOOK_SECRET`** (nuevos valores aleatorios de 24 bytes). El CRM aún no tenía registrado el webhook, por lo que la rotación no afecta integraciones activas.
- El resto de claves (Supabase, JWT, SMTP) se conservaron de la configuración existente.

El archivo temporal con secretos se eliminó del VPS tras crear el contenedor.

## 3. Pendiente externo para completar S9

| Variable | Destino |
|---|---|
| `CRM_API_URL`, `CRM_API_TOKEN` | área de CRM |
| `CRM_WEBHOOK_SECRET` | entregar de forma segura al CRM (valor rotado) |
| `SAB_*` | convenio con las SAB |
| `ERP_API_URL`, `ERP_API_TOKEN` | ERP/contabilidad |
| `SUNAT_API_URL`, `SUNAT_API_TOKEN`, `SUNAT_RUC` | facturación electrónica |

Tras inyectarlas en el VPS, recrear el contenedor (`docs/S3_Despliegue_VPS.md` §3) y ejecutar los criterios de aceptación de `docs/S9_Integration_Spec.md` §5.

## 4. Rollback

La imagen anterior `orion-web:v10` sigue disponible. Para volver: recrear el contenedor con `orion-web:v10`. La migración `0021` es aditiva (no elimina datos).
