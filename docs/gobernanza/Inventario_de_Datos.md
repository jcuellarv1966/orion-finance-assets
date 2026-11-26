# Inventario de datos · ORIÓN (BORRADOR)

> Estado: **borrador S11-06** · Pendiente de aprobación por el Oficial de Cumplimiento.

| Conjunto de datos | Esquema/tabla | Categoría | Responsable | Retención |
|---|---|---|---|---|
| Identidad y roles | `auth.users`, `app.profiles` | Datos personales | Backend | while account active |
| Expedientes KYC/PLAFT | `app.kyc_records` | Datos sensibles (GAFI/OFAC, DJ) | Cumplimiento | 10 años (PDT 0617) |
| Clientes y mandatos | `app.clients`, `app.mandates` | Datos personales y financieros | Operaciones | 10 años |
| Pagarés y retenciones | `app.pagares`, `app.account_statements` | Datos financieros | Tesorería | 10 años |
| Documentos firmados | `app.documents` (Storage privado) | Datos sensibles | Operaciones | 10 años |
| Soporte | `app.support_tickets` | Datos personales | Soporte | 3 años |
| Auditoría | `audit.audit_log` | Metadatos de acceso | Seguridad | 2 años |
| Cola de notificaciones | `app.notification_outbox` | Datos de contacto | Backend | 90 días |

Las tablas están protegidas por RLS; los roles internos se verifican con `private.has_good_role()` y las escrituras sensibles exigen `aal2`.
