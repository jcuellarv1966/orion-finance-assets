# Auditoría de avance efectivo · Sprints 01 al 08 — ORIÓN
**Fecha:** 25 de noviembre de 2026
**Alcance:** S1 a S8 (más los avances de S9 ejecutados: INT-05 y RLS de notifications)
**Método:** contraste de informes de ejecución, migraciones aplicadas, rutas reales, pipelines y estado de producción.

## 1. Conclusión general
Los ocho sprints están **ejecutados y desplegados**. El avance declarado en los informes coincide con la evidencia técnica: 19 migraciones aplicadas (más 1 de corrección de auditoría), 15 tablas de negocio en `app`, 39 rutas/páginas, 79 pruebas unitarias y 10 suites de invariantes SQL. Producción sirve `orion-web:v9`.

## 2. Avance por sprint

| Sprint | Objetivo planificado | Evidencia efectiva | Estado |
|---|---|---|---|
| S1 | Identidad y SSO | Login Google + PKCE, `/mfa` TOTP, guardas `aal2`, hook `app_role`; OAuth y MFA verificados en VPS | Completo |
| S2 | Esquemas y RLS | 13 tablas base, 10 policies, 5 vistas `security_invoker`, retención PDT 0617; pgTAP S2 24/24 | Completo |
| S3 | Web pública | 6 rutas públicas, registro UC-02 atómico, cola y worker; SMTP verificado con envío real; pgTAP S3 13/13 e integraciones 11/11 | Completo |
| S4 | Intranet base | Panel, KYC (solo lectura en ese sprint), documentos, RLS de profiles; bucket `orion-documents`; pgTAP S4 10/10 | Completo |
| S5 | KYC y cumplimiento | `/intranet/cumplimiento`, RPC `submit_kyc`/`review_kyc`, constraints verificadas; pgTAP S5 indicado en informe | Completo |
| S6 | PMS y conciliación | `sab_extract`, importación CSV idempotente, TWR compuesto, snapshot 07:50; pgTAP S6 9/9 | Completo |
| S7 | Extranet cliente | Cartera, estados PDF con marca de agua, documentos, RLS de `client_id`; pgTAP S7 8/8 | Completo |
| S8 | Firma, pagarés y soporte | Pagarés con retención, firma de mandato, tickets `support_tickets`, tesorería; pgTAP S8 7/7 | Completo |

## 3. Verificación consolidada

- `npm run verify`: **17 archivos / 79 pruebas**, lint y tipos limpios, build en verde.
- Invariantes SQL (`tests/sql/*_assert.sql`): base, S2, S4, S5, S6, S7 y S8 en verde.
- pgTAP ejecutados en VPS: S2, S4, S5, S6, S7, S8 (RLS y tickets) y S3/S4/S5/S6/S7/S8 según informes.
- Producción: `orion-web:v9`, `/api/health` → `sprint: S8`, `environment: production`.
- Rutas públicas (200): `/`, institucional, educación, seminarios, legal, robots, sitemap, login, health.
- Rutas privadas (303 a `/login` sin sesión): 11 rutas de intranet/extranet.
- Cron en contenedor: worker 15 min, conciliación 07:50, sync SAB 07:30.
- Tablas `app` en VPS (15): clients, profiles, kyc_records, mandates, orders, positions, pagares, documents, notifications, sab_extract, reconciliation_log, account_statements, support_tickets, notification_outbox, crm_webhook_events.

## 4. Hallazgo detectado y corregido

**RLS redundante en `app.mandates`:** la migración `0016` creó `mandates_read_scoped` (`FOR ALL`, con `client_ids`) y la `0017` añadió `mandates_client_read` (`SELECT`) y `mandates_staff_manage` (`ALL`, solo roles internos). PostgreSQL combina políticas con OR, por lo que la política antigua permitía a un cliente **escribir** sus mandatos. Se creó la migración `0019_audit_drop_mandates_read_scoped.sql`, se aplicó en el VPS y se actualizaron los invariantes (`s7_assert`, `s8_assert`). Estado final en producción: solo `mandates_client_read` y `mandates_staff_manage`.

## 5. Pendientes reales tras la auditoría

| Ítem | Origen | Situación |
|---|---|---|
| `CRM_API_URL` / `CRM_API_TOKEN` | S3 | Sin configurar; contrato en `docs/CRM_Integration_Spec.md`. `CRM_WEBHOOK_SECRET` sí está listo. |
| Credenciales SAB (`SAB_*`) | S9 / INT-05 | Integración implementada y desplegada; sin credenciales el cron omite la descarga. Importación manual por CSV activa. |
| Google Client Secret y re-enrolamiento TOTP | S1 | Acciones externas del propietario. |
| Health `sprint` | S9 | Production reporta S8 aunque el código incluye avances de S9 (INT-05); no se cambió porque S9 no está completo. |
| S9 restante (CRM, SUNAT, ERP) | S9 | No ejecutado; fuera del alcance S1-S8 de esta auditoría. |

## 6. Notas de consistencia

- Los informes de S0 a S8 existen y reflejan el backlog ejecutado; no se encontraron informes de S9.
- La RLS de `app.notifications` figuraba como pendiente de S9, pero ya está resuelta (`notifications_client_read`, `notifications_staff_manage`, verificadas en VPS).
- Las carpetas duplicadas y temporales de transferencia fueron eliminadas; queda una sola carpeta canónica del proyecto.
