# ORIÓN · Revisión de RLS y grants (Sprint 10)

**Fecha:** 26 de noviembre de 2026
**Fuente:** `scripts/s10_security_review.sql` ejecutado en el VPS (`orionfinanceassets-supabase-zvjo8o-db-1`), solo lectura
**Resultado:** **Conforme**. Sin cambios de base de datos.

## 1. Tablas expuestas

20 tablas en los esquemas `content`, `app` y `audit`, **todas con `rowsecurity = true`** y `FORCE ROW LEVEL SECURITY = false` (correcto: el dueño de la tabla no necesita forcear RLS).

| Esquema | Tablas | Políticas |
|---|---|---|
| `content` | pages, events, assets, event_registrations | 1, 1, 1, 0 |
| `app` | clients, profiles, kyc_records, mandates, orders, positions, pagares, documents, notifications, notification_outbox, sab_extract, reconciliation_log, account_statements, support_tickets, crm_webhook_events | 1, 1, 1, 2, 1, 1, 1, 1, 2, 0, 1, 1, 2, 3, 0 |
| `audit` | audit_log | 1 |

Las tres tablas con **0 políticas** (`content.event_registrations`, `app.notification_outbox`, `app.crm_webhook_events`) son internas: no tienen grants para `anon` ni `authenticated`, por lo que quedan en **denegar por defecto**. Es el comportamiento previsto.

## 2. Grants

- `anon`: solo `SELECT` en `content.pages`, `content.events`, `content.assets` y `content.vw_public_pages`.
- `authenticated`: CRUD en tablas operativas de `app`, siempre filtrado por RLS; `SELECT` en las 5 vistas `security_invoker` y en `audit.audit_log`.
- No hay grants de `anon` a esquemas `app` ni `audit`.

## 3. Funciones `SECURITY DEFINER`

13 funciones, **todas con `search_path=""`**: 8 en `app` (`approve_document`, `approve_statement`, `import_sab_extract`, `register_document`, `review_kyc`, `snapshot_reconciliation`, `submit_kyc`), 5 en `private` (`audit_insert`, `client_ids`, `current_app_role`, `current_claims`, `has_good_role`) y el hook `public.custom_access_token_hook`. No se encontró ninguna función `SECURITY DEFINER` sin `search_path` fijo.

## 4. Políticas por tabla

22 políticas en total, todas `PERMISSIVE` y con `cmd` coherente con su propósito (lectura de cliente, gestión de staff o ALL interno). Los casos críticos verificados:

- `app.mandates`: solo `mandates_client_read` (SELECT) y `mandates_staff_manage` (ALL). La política obsoleta `mandates_read_scoped` no existe (migración `0019`).
- `app.notifications`: `notifications_client_read` y `notifications_staff_manage` (migración `0017`).
- `app.support_tickets`: inserción del cliente, lectura del cliente y gestión de staff (3 políticas).
- `app.account_statements`: lectura del cliente solo con estado aprobado + gestión interna.

## 5. Conclusión

La revisión RLS exigida por S10 está **cubierta por la evidencia existente**: 111/111 pruebas pgTAP (incluidos tests de permitidos/denegados) y esta inspección directa de políticas, grants y funciones. No se requieren cambios.
