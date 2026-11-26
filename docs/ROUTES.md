# Mapa de rutas (App Router)

S0 entregó la base, S1 la identidad y el SSO, S2 el modelo de datos, S3 la web
pública, S4 la intranet base, S5 el KYC, S6 la conciliación, S7 la extranet y S8
la firma, los pagarés y el soporte. S9 incorpora los conectores ERP/SUNAT en modo
preparado y la gobernanza P-11. Las zonas `(auth)` y `(portal)` siguen detrás de
la guarda `aal2` y `noindex`.

| Ruta | Grupo | WF | Sprint | Estado | Consulta / bloque |
|---|---|---|---|---|---|
| `/` | `(public)` | WF-01 | S3 | Implementado | `content.vw_public_pages` |
| `/institucional` | `(public)` | WF-08 | S3 | Implementado | `content.pages` |
| `/educacion` | `(public)` | WF-09 | S3 | Implementado | Contenido revisado por Cumplimiento |
| `/seminarios` | `(public)` | WF-11 | S3 | Implementado | `content.events` + `event_availability` |
| `/legal` | `(public)` | WF-12 | S3 | Implementado | `content.pages` (`legal/*`) |
| `/api/seminarios` | API | UC-02 | S3 | Implementado | `content.register_for_event` |
| `/login` | `(auth)` | WF-07 | S1 | Implementado | OAuth + PKCE / correo |
| `/mfa` | `(auth)` | WF-07 | S1 | Implementado | Enrolamiento / challenge TOTP |
| `/auth/callback` | API | — | S1 | Implementado | `exchangeCodeForSession` + rol |
| `/auth/logout` | API | — | S1 | Implementado | `signOut` + auditoría |
| `/portal` | `(portal)` | — | S1 | Implementado | Dispatcher por `role` |
| `/intranet` | `(portal)` | WF-13 | S4 | Implementado | `vw_client_summary` + `vw_pending_kyc` · `aal2` |
| `/intranet/operaciones` | `(portal)` | WF-14 | S4 / S6 | Implementado | `vw_daily_reconciliation` vs `sab_extract`, `vw_client_twr`, `reconciliation_log` |
| `/api/intranet/sab/importar` | API | UC-09 | S6 | Implementado | `app.import_sab_extract` · roles internos + `aal2` |
| `/api/intranet/sab/reconcile` | API | P-06 | S6 | Implementado | `app.snapshot_reconciliation` · solo `CRON_SECRET` (07:50) |
| `/api/intranet/sab/sync` | API | INT-05 | S9 | Implementado | Descarga SFTP/HTTP + importación · cron 07:30 · sin credenciales = omite |
| `/api/intranet/integraciones/erp` | API | INT-03 | S9 | Implementado | Encola `erp_sync` con sobre P-11 · `admin`/`operations` + `aal2` |
| `/api/intranet/integraciones/sunat` | API | INT-04 | S9 | Implementado | Encola `sunat_invoice` con aprobación · `admin`/`compliance` + `aal2` |
| `/intranet/documentos` | `(portal)` | WF-16/17 | S4 | Implementado | `app.documents` + matriz RACI e inventario |
| `/api/intranet/documentos` | API | P-01/P-03 | S4 | Implementado | `app.register_document` · roles internos |
| `/api/intranet/documentos/[id]/aprobar` | API | P-02/P-04 | S4 | Implementado | `app.approve_document` · admin/compliance/operations |
| `/api/intranet/documentos/upload` | API | P-01/P-03 | S4 | Implementado | Storage `orion-documents` + `app.register_document` |
| `/api/intranet/documentos/[id]/url` | API | P-03 | S4 | Implementado | Enlace firmado de 1 hora |
| `/extranet` | `(portal)` | WF-18 | S7 | Implementado | Resumen del titular · RLS `client_id` |
| `/extranet/cartera` | `(portal)` | WF-19 | S7 | Implementado | `vw_client_summary`, `vw_client_twr`, `positions` |
| `/extranet/estados` | `(portal)` | WF-20 | S7 | Implementado | `app.account_statements` aprobados |
| `/extranet/documentos` | `(portal)` | WF-21 | S7 | Implementado | `app.documents` + enlace firmado |
| `/intranet/cumplimiento` | `(portal)` | WF-15 | S5 | Implementado | `app.vw_pending_kyc` + `app.clients` · `aal2` |
| `/api/intranet/kyc` | API | UC-03 | S5 | Implementado | `app.submit_kyc` + evidencia DJ en Storage |
| `/api/intranet/kyc/[id]/revisar` | API | UC-04 | S5 | Implementado | `app.review_kyc` · admin/compliance/operations · `aal2` |
| `/api/health` | API | — | S0 | Implementado | Sin datos; verificación del pipeline |
| `/api/crm/webhook` | API | INT-02 | S3 | Implementado | Firma HMAC-SHA256 |
| `/api/integrations/dispatch` | API | INT-02/03/04/06 | S3 / S9 | Implementado | Worker SMTP, CRM, ERP y SUNAT protegido por `CRON_SECRET` |
| `/api/reportes/[id]` | API | WF-20 | S7 | Implementado | PDF con marca de agua · `private, no-store` |
| `app.mandates` | Tabla | S7/S8 | RLS activa | Política `mandates_client_read` y `mandates_staff_manage` |
| `app.notifications` | Tabla | S7/S9 | RLS activa | Política `notifications_client_read` y `notifications_staff_manage` |
| `/api/intranet/reportes/[id]/aprobar` | API | UC-06 | S7 | Implementado | `app.approve_statement` · roles internos + `aal2` |
| `/api/clientes/documentos/[id]` | API | WF-21 | S7 | Implementado | Enlace firmado de 10 min · RLS por titular |
| `/extranet/pagares` | `(extranet)` | WF-22 | S8 | Implementado | `app.pagares` · cálculo de retención PDT 0617 |
| `/extranet/documentos/firma` | `(extranet)` | WF-23 | S8 | Implementado | `app.mandates` · firma digital |
| `/extranet/soporte` | `(extranet)` | WF-25 | S8 | Implementado | `app.support_tickets` · UC-11 |
| `/intranet/tesoreria` | `(portal)` | WF-17 | S8 | Implementado | Pagarés próximos a vencer |
| `/api/extranet/soporte/ticket` | API | UC-11 | S8 | Implementado | `app.support_tickets` · rol `client` + `aal2` |
| `/api/extranet/documentos/firmar` | API | UC-08 | S8 | Implementado | Firma de mandato por titular |
| `/api/intranet/tesoreria/vencimientos` | API | UC-12 | S8 | Implementado | Solo roles internos · `aal2` |

## Reglas transversales

- `proxy.ts` renueva la sesión en cada petición y aplica las guardas: sin sesión →
  `/login?next=…`; con `aal1` → `/mfa?next=…`; con `aal2` → paso libre.
- El gate `/mfa` consulta `mfa.listFactors()` para decidir entre enrolamiento y
  challenge, y devuelve al usuario a `next` tras verificar.
- Las rutas privadas usan `getClaims()` en servidor antes de devolver datos;
  nunca `getSession()`. El layout de `(portal)` repite la comprobación.
- `/auth/callback` valida `next` con `safeNextPath()` para impedir open redirects.
- Sin ISR en rutas privadas: `export const dynamic = "force-dynamic"`.
- El rol funcional se lee de `app_metadata.role` vía custom access token hook
  (`app_role`); el claim JWT `role` permanece reservado a PostgREST.
- S4: las escrituras del gestor documental solo ocurren mediante las RPC
  `app.register_document` y `app.approve_document`, con validación en BD, doble
  comprobación de rol y evento en `audit.audit_log`. Los archivos se suben al
  bucket privado `orion-documents` (50 MB) con clave de servicio; las descargas
  son enlaces firmados de 1 hora. No hay URLs públicas ni políticas
  `storage.objects` expuestas.
