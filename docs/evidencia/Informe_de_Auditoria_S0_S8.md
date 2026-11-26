# Auditoría de avance efectivo · Sprints 00 al 08 — ORIÓN
**Fecha:** 25 de noviembre de 2026
**Alcance:** S0 a S8 (más los avances de S9 ya ejecutados: INT-05 y RLS de `notifications`)
**Método:** contraste del Plan de Trabajo, los informes de ejecución, el código fuente, las migraciones, las rutas, los pipelines y el estado de producción
**Código fuente:** `_Aplicacion_ORION`
> Esta auditoría complementa `Informe_de_Auditoria_S1_S8.md` incorporando el Sprint 0 y el detalle ítem por ítem de cada sprint.

## 00. Guía de lectura
| Sección | Contenido |
|---|---|
| 01 | Conclusión general |
| 02 | Verificación ejecutada en esta auditoría |
| 03 | Avance detallado por sprint |
| 04 | Hallazgo detectado y corregido |
| 05 | Pendientes reales |
| 06 | Recomendación de cierre |
| 07 | Correcciones ejecutadas tras la auditoría |
| 08 | Fuentes |

## 01. Conclusión general

Los nueve sprints del rango S0–S8 están **ejecutados y desplegados**. El avance declarado en los informes coincide con la evidencia técnica verificada:

| Indicador | Resultado |
|---|---|
| Backlog completado | S0 10/10 · S1 10/10 · S2 10/10 · S3 12/12 (uno "preparado") · S4 6/6 · S5 6/6 · S6 6/6 · S7 6/6 · S8 5/5 |
| Migraciones | 20 archivos: 0000–0018 más `0019_audit_drop_mandates_read_scoped.sql` (correctiva) |
| Rutas | 41 archivos `page.tsx`/`route.ts`, más `robots.ts` y `sitemap.ts`; Proxy activo |
| Pruebas unitarias | 17 archivos / **79/79 pruebas** en verde |
| Pruebas SQL | 10 suites pgTAP y 7 invariantes SQL |
| Producción | `orion-web:v9`, `/api/health` → `sprint: S8`, `environment: production` |

**No quedan tareas funcionales pendientes dentro del alcance S0–S8.** Los pendientes son credenciales/acciones externas, mejoras no bloqueantes y los sprints S9–S11 (fuera de alcance).

## 02. Verificación ejecutada en esta auditoría

| Comando / control | Resultado observado |
|---|---|
| `npm run lint` | 0 errores, 6 advertencias (`no-unused-vars` en tipos/variables no usados) |
| `npm run typecheck` | `tsc --noEmit` sin errores |
| `npm test` | 17 archivos, 79/79 pruebas en verde |
| `npm run build` | Correcto; 44 entradas en el manifiesto (incluye `_not-found`, `robots.txt` y `sitemap.xml`) y Proxy |
| Migraciones en repositorio | 0000 a 0019 presentes |
| `GET /api/health` en producción | `{"status":"ok","sprint":"S8","environment":"production"}` |
| Rutas públicas en producción | `/`, `/seminarios`, `/legal` → HTTP 200 |
| Rutas privadas en producción | `/intranet`, `/extranet/cartera` → 303 a `/login`; `/api/intranet/kyc` → 405/401 sin sesión |
| Cron del contenedor | `entrypoint.sh`: worker 15 min, conciliación 07:50, sync SAB 07:30 |
| `.env.local` local | `CRON_SECRET` y `SMTP_PASS` configurados; `CRM_*` vacíos; `SAB_*` no definidos |
| Historial Git | Un único commit (`first commit`); la trazabilidad por sprint reside en los informes |

## 03. Avance detallado por sprint

### S0 · Preparación y cimientos (10/10)
| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| S0-01 | Repositorio y toolchain (Node 24, TS estricto, ESLint, Vitest) | Completado | `package.json`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts` |
| S0-02 | App Router base, layout y health check | Completado | `app/layout.tsx`, `app/page.tsx`, `app/api/health/route.ts` |
| S0-03 | Tokens cobalto con Tailwind v4 `@theme` | Completado | `app/globals.css`, `postcss.config.mjs` |
| S0-04 | Clientes Supabase SSR (browser, servidor, admin, proxy) | Completado | `lib/supabase/{client,server,admin,proxy,callback}.ts` |
| S0-05 | Proxy de sesión con `getClaims()` y anti-caché | Completado | `proxy.ts`, `lib/auth/claims.ts` |
| S0-06 | Migraciones base: 4 esquemas, 3 roles, helpers y auditoría | Completado | `0000`–`0003` |
| S0-07 | Docker Compose, Kong y nginx edge | Completado | `docker-compose.yml`, `config/kong.yml`, `nginx/orion.conf` |
| S0-08 | CI/CD con lint, tipos, pruebas, build y SQL/pgTAP | Completado | `.github/workflows/ci.yml` |
| S0-09 | Documentación: README, `.env.example`, mapa WF→sprint | Completado | `README.md`, `.env.example`, `docs/ROUTES.md` |
| S0-10 | Despliegue en VPS Hostinger/Dokploy con HTTPS | Completado (verificado en S1) | 11 contenedores, Let's Encrypt, gateway 200 |

### S1 · Identidad y SSO (10/10)
| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| S1-01 | Rol funcional en el JWT (`app_role`/`client_id`) | Completado | `0004_auth_claims.sql`, `supabase/hooks/custom_access_token.sql` |
| S1-02 | Pantalla de acceso (WF-07, OAuth + PKCE y correo) | Completado | `app/(auth)/login/*` |
| S1-03 | Callback OAuth y `safeNextPath()` | Completado | `app/auth/callback/route.ts`, `lib/auth/redirect.ts` |
| S1-04 | Guardas de ruta (`proxy.ts` + layout `(portal)`) | Completado | `lib/auth/guards.ts` |
| S1-05 | MFA TOTP (enrolamiento y challenge, exige `aal2`) | Completado | `app/(auth)/mfa/*`, `lib/auth/mfa.ts` |
| S1-06 | Cierre de sesión con auditoría | Completado | `app/auth/logout/route.ts`, `lib/auth/audit.ts` |
| S1-07 | Zonas protegidas intranet/extranet | Completado | `app/(portal)/*` |
| S1-08 | Pruebas (23 + invariantes SQL) | Completado | `lib/auth/*.test.ts`, `tests/sql/base_assert.sql` |
| S1-09 | CI aplica también el hook SQL | Completado | `.github/workflows/ci.yml` |
| S1-10 | Credenciales Google y MFA reales verificadas en VPS | Completado | OAuth 302 y JWT con `app_role` en Hostinger |

### S2 · Esquemas y RLS (10/10)
| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| S2-01 | Diagnóstico de la BD (0 tablas, 1 política, mismatch de claims) | Completado | Informe S2 |
| S2-02 | Modelo de negocio: 13 tablas + `audit_log` = 14 | Completado | `0005_s2_business_tables.sql` |
| S2-03 | Retención PDT 0617 como columna generada (5%) | Completado | `app.pagares.withholding = round(principal*0.05,2)` |
| S2-04 | Reglas KYC/órdenes: aprobador distinto y GAFI/OFAC | Completado | Constraints `kyc_distinct_approver`, `kyc_approval_complete` |
| S2-05 | 10 políticas RLS por rol funcional y `client_id` | Completado | `0006_s2_rls_policies.sql` |
| S2-06 | 5 vistas `security_invoker = true` | Completado | `0007_s2_views.sql` |
| S2-07 | Framework pgTAP 1.3.3 | Completado | `0008_s2_pgtap.sql` |
| S2-08 | 24/24 aserciones pgTAP + invariantes | Completado | `supabase/tests/s2.sql`, `tests/sql/s2_assert.sql` |
| S2-09 | Exposición PostgREST ampliada y stack redesplegado | Completado | `PGRST_DB_SCHEMAS` |
| S2-10 | RLS con JWT reales y limpieza de datos de prueba | Completado | Dueño 1 fila / ajeno 0 filas / admin 1 fila |

> Nota: el esquema `client` del diseño se sustituyó por los claims `client_id`/`client_ids`; `profiles`, `mandates` y `notifications` quedaron en denegar por defecto hasta S4, S7 y S9.

### S3 · Web pública (12/12; un ítem "preparado")
| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| S3-01 | Layout público `(public)` | Completado | `app/(public)/layout.tsx` |
| S3-02 | Portada desde `vw_public_pages` | Completado | `app/(public)/page.tsx` |
| S3-03 | Institucional | Completado | `app/(public)/institucional/page.tsx` |
| S3-04 | Educación (sin recomendaciones de inversión) | Completado | `app/(public)/educacion/*` |
| S3-05 | Seminarios y agenda | Completado | `app/(public)/seminarios/*` |
| S3-06 | Formulario UC-02 (nombre, correo, consentimiento) | Completado | `registration-form.tsx`, `lib/domain/seminario.ts` |
| S3-07 | Alta atómica y aforo (`confirmed`/`waitlist`) | Completado | `0009`, `content.register_for_event` |
| S3-08 | Correo de confirmación y worker SMTP | Completado (verificado 25/11) | `0011`, `lib/integrations/mailer.ts`, `outbox` |
| S3-09 | CRM INT-02: salida REST e webhook firmado | **Preparado** — faltan credenciales | `0012`, `lib/integrations/crm.ts`, `/api/crm/webhook` |
| S3-10 | Enlace seguro a `/login` sin botón promocional | Cubierto | Navegación pública |
| S3-11 | `robots.txt` y `sitemap.xml` | Completado | `app/robots.ts`, `app/sitemap.ts`, `tests/seo.test.ts` |
| S3-12 | Publicación en VPS con HTTPS y worker | Completado | Traefik + Let's Encrypt, `orion-web` |

> pgTAP S3 13/13 e integraciones 11/11. `CRM_WEBHOOK_SECRET` sí está inyectado en el VPS; faltan `CRM_API_URL` y `CRM_API_TOKEN`.

### S4 · Intranet base (6/6)
| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| S4-01 | Panel WF-13 (KPIs y expedientes) | Completado | `app/(portal)/intranet/page.tsx` |
| S4-02 | Operaciones WF-14 | Completado | `app/(portal)/intranet/operaciones/*` |
| S4-03 | Gestor documental WF-16/17 | Completado (metadatos + Storage privado) | `app.register_document`, `app.approve_document`, bucket `orion-documents` |
| S4-04 | Actas, matriz RACI e inventario (P-01 a P-04) | Completado | `/intranet/documentos` |
| S4-05 | RLS de `profiles` y RPC de documentos | Completado y aplicado en VPS | `0013_s4_intranet.sql`, pgTAP 10/10 |
| S4-06 | Pruebas y DoD | Completado | 9 pruebas nuevas, 52/52 totales, build 25 rutas |

### S5 · KYC y cumplimiento (6/6)
| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| S5-01 | Pantalla WF-15 `/intranet/cumplimiento` | Completado | `app/(portal)/intranet/cumplimiento/*` |
| S5-02 | Alta de expediente y evidencia DJ | Completado | `app.submit_kyc`, `/api/intranet/kyc` |
| S5-03 | Evidencia DJ en bucket privado | Completado | `kind='dj_patrimony'` en `app.documents` |
| S5-04 | Checklist GAFI/OFAC antes de aprobar | Completado | `kyc_records`, validación en RPC |
| S5-05 | Aprobación/rechazo (`aal2`, aprobador distinto) | Completado | `app.review_kyc`, `/api/intranet/kyc/[id]/revisar` |
| S5-06 | Panel, 5 pruebas y DoD | Completado | `0014`, pgTAP 8/8, 57/57 pruebas |

### S6 · PMS y conciliación (6/6)
| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| S6-01 | Tabla `app.sab_extract` con RLS y unicidad | Completado | `0015_s6_pms.sql` |
| S6-02 | Importación CSV idempotente | Completado | `app.import_sab_extract`, `lib/domain/sab.ts` |
| S6-03 | Conciliación real PMS vs custodio | Completado | `vw_daily_reconciliation` usa `sab_extract` |
| S6-04 | TWR compuesto | Completado | `vw_client_twr = exp(sum(ln(1+r))) - 1` |
| S6-05 | Snapshot diario y cron 07:50 | Completado | `reconciliation_log`, `app.snapshot_reconciliation` |
| S6-06 | Pantalla, 5 pruebas y DoD | Completado | Importador en `/intranet/operaciones`, 62/62 pruebas, pgTAP 9/9 |

### S7 · Extranet cliente (6/6)
| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| S7-01 | RLS de `app.mandates` | Completado en S7; **corregido** tras la auditoría | `0016` → política inválida retirada por `0019` |
| S7-02 | Inicio `/extranet` | Completado | Sustituye al placeholder de S1 |
| S7-03 | Cartera UC-05 con RLS por `client_id` | Completado | `/extranet/cartera` |
| S7-04 | Estados UC-06 aprobados, PDF con marca de agua | Completado | `app.account_statements`, `lib/reports/pdf.ts` |
| S7-05 | Documentos con enlace firmado temporal | Completado | `/extranet/documentos`, `/api/clientes/documentos/[id]` |
| S7-06 | DoD: 5 pruebas, pgTAP/RLS y build | Completado | 67/67 pruebas, pgTAP 8/8 |

> Adicionalmente se resolvió la RLS de `app.notifications` (migración `0017`, pgTAP 8/8), prevista originalmente para S9.

### S8 · Firma, pagarés y soporte (5/5)
| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| S8-01 | Consulta de pagarés UC-07 | Completado | `/extranet/pagares`, retención PDT 0617 |
| S8-02 | Firma de mandato UC-08 | Completado | `/extranet/documentos/firma`, `/api/extranet/documentos/firmar` |
| S8-03 | Tickets de soporte UC-11 | Completado | `/extranet/soporte`, `app.support_tickets` |
| S8-04 | Tesorería UC-12 (vencimientos a 15 días) | Completado | `/intranet/tesoreria`, vencimientos con `aal2` |
| S8-05 | Reglas: interés = principal × TEA, retención 5%, sin botón de pago | Completado | `lib/domain/pagare.ts`, columna generada |

> Migración `0018`, pgTAP 7/7, 74/74 pruebas, imagen `orion-web:v8`. El informe S8 dice "7/8" en el encabezado, pero su tabla de verificación y esta auditoría confirman **7/7**.

## 04. Hallazgo detectado y corregido

**RLS redundante en `app.mandates`:** la migración `0016` creó `mandates_read_scoped` (`FOR ALL`, con `client_ids`) y `0017` añadió `mandates_client_read` (`SELECT`) y `mandates_staff_manage` (`ALL`, solo roles internos). PostgreSQL combina políticas con OR, de modo que la política antigua permitía a un cliente **escribir** sus mandatos. Se creó `0019_audit_drop_mandates_read_scoped.sql`, se aplicó en el VPS y se actualizaron los invariantes `s7_assert` y `s8_assert`. Estado final en producción: solo `mandates_client_read` y `mandates_staff_manage`.

## 05. Pendientes reales

### 5.1 Bloqueantes para cerrar integraciones (S9)
| Ítem | Origen | Situación | Responsable / acción |
|---|---|---|---|
| `CRM_API_URL` / `CRM_API_TOKEN` | S3 (S3-09) | Adaptadores, cola y webhook listos; sin credenciales los eventos `crm_registration` permanecen en `app.notification_outbox` | Entregar URL HTTPS y token de servicio del CRM; contrato en `docs/CRM_Integration_Spec.md` |
| Registro del webhook CRM | S3 | ORIÓN ya generó `CRM_WEBHOOK_SECRET` y verificó HMAC (200 válido / 401 inválido); falta registrar la URL en el CRM | Equipo CRM, por canal seguro |
| Credenciales SAB (`SAB_*`) | S6 / INT-05 (S9) | Adaptador SFTP/HTTP, `/api/intranet/sab/sync` y cron 07:30 desplegados; sin credenciales el job omite la descarga (`omitido: true`). La importación manual por CSV sigue activa | Configurar `SAB_API_URL`/`SAB_API_TOKEN` o `SAB_HOST`/`SAB_USER`/`SAB_PASSWORD` (o `SAB_PRIVATE_KEY`) y `SAB_REMOTE_PATH` en el VPS |

### 5.2 Acciones externas del propietario (heredadas de S0/S1)
| Ítem | Origen | Situación |
|---|---|---|
| Google Client Secret | S1 | Quedó expuesto en la conversación y se conservó por decisión del propietario; no bloquea el SSO, pero se recomienda rotarlo |
| Re-enrolamiento TOTP | S1 | Factor de prueba eliminado; borrar la cuenta antigua de la app autenticadora y enrolar de nuevo |

### 5.3 Mejoras y deuda técnica no bloqueante
| Ítem | Origen | Situación |
|---|---|---|
| Health `sprint` | S9 | Producción reporta S8 aunque `orion-web:v9` incluye avances de S9 (INT-05); no se cambió porque S9 no está completo |
| Parser CSV simple | S6 | Sin soporte de comas dentro de comillas; ampliar si el formato real del custodio lo requiere |
| DJ vigente (30 días) | S5 | Regla aplicada en la RPC `app.review_kyc`, no cubierta por una `constraint` SQL |
| Lint | Global | 6 advertencias `no-unused-vars` (0 errores); no afectan build ni pruebas |
| Documentación | Global | `package.json` sigue en `0.3.0-sprint3`; `.env.example` encabezado "Sprint 0"; `docs/ROUTES.md` tiene filas duplicadas marcadas "Reservado"; informe S8 dice "pgTAP 7/8"; `CRM_WEBHOOK_SECRET` vacío en `.env.local` pero configurado en el VPS |
| Trazabilidad Git | Global | Repositorio con un solo commit; el histórico por sprint depende de los informes de ejecución |

### 5.4 Fuera de alcance de esta auditoría
S9 completo (CRM, SUNAT, ERP), S10 (calidad y seguridad: OWASP 2025, Gherkin, accesibilidad WCAG 2.2, pruebas de carga) y S11 (hardening, respaldos, DR, release 1.0) **no están ejecutados**. No se encontraron informes de ejecución de S9.

## 06. Recomendación de cierre

El MVP (S0–S8) se da **por cerrado** mediante `Acta_de_Cierre_MVP_S0_S8.md`. La aplicación de la migración `0020` en el VPS se completó el 25/11/2026 (procedimiento y evidencia en `docs/Auditoria_S0_S8_Despliegue.md` y en el acta de cierre). Para abrir S9 conviene, en este orden: (1) credenciales CRM y registro del webhook, (2) credenciales SAB para activar el cron 07:30, (3) rotación del Google Client Secret y re-enrolamiento TOTP por parte del propietario, y (4) al culminar S9, actualizar el valor de `sprint` en `/api/health` y el `version` de `package.json`.

## 07. Correcciones ejecutadas tras la auditoría

Ejecutadas el 25 de noviembre de 2026 sobre `_Aplicacion_ORION` (deuda técnica no bloqueante de la sección 5.3):

| Ítem | Corrección | Verificación |
|---|---|---|
| Parser CSV (S6) | `lib/domain/sab.ts` ahora divide registros con un autómata que respeta comillas dobles, comas y saltos de línea internos (RFC 4180); `valor()` solo recorta espacios. | Nueva prueba en `lib/domain/sab.test.ts` con `"ACCION,A"`, `"BONO ""B"""` y campo multilínea; `npm test` 80/80. |
| DJ vigente (S5) | Migración `0020_s5_dj_vigencia.sql`: trigger `kyc_dj_vigente` que bloquea aprobaciones con `dj_date` anterior a 30 días (o nulo). `current_date` es STABLE, por eso se usa trigger y no `CHECK`. | Invariante ampliado en `tests/sql/s5_assert.sql`; pgTAP S5 ampliado a 10 pruebas (nueva comprobación de trigger y `throws_ok`). Prueba funcional en Postgres local: DJ de 31 días → error `23514`; DJ vigente → `approved`. **Aplicado en el VPS el 25/11/2026** con `scripts/auditoria_s0_s8_full.sql`: pgTAP 10/10, trigger activo y 0 filas de prueba. Verificación HTTP: health `S8`/`production`, `/` 200, `/intranet` 303. |
| Lint (6 advertencias) | Se eliminaron tipos y variables sin uso en `page.tsx` de operaciones, rutas de firma y tickets, import de `sabConfigurado` en `/api/intranet/sab/sync`, parámetro `request` en `/api/intranet/tesoreria/vencimientos` y el bloque muerto de generación de JWT en `scripts/tutorial/capturar.mjs`. | `npm run lint`: 0 errores, 0 advertencias. |
| Documentación | `package.json` y lockfile a `0.8.0-sprint8`; `.env.example` actualizado a S0–S8 con nota sobre `CRM_WEBHOOK_SECRET`; README y `docs/ROUTES.md` actualizados al estado S8; informe S8 corregido a pgTAP 7/7. | Revisión de archivos y grep de referencias obsoletas. |
| Pipeline | Sin cambios funcionales en rutas ni reglas de negocio. | `npm run verify`: lint, tipos, 80/80 pruebas y build en verde. |

**No ejecutadas deliberadamente** (requieren decisión o acceso externo): el valor `sprint` de `/api/health` sigue en S8 hasta cerrar S9; `CRM_API_URL`/`CRM_API_TOKEN`, credenciales `SAB_*` y el registro del webhook CRM son externos; la rotación del Google Client Secret y el re-enrolamiento TOTP son acciones del propietario; `CRM_WEBHOOK_SECRET` no se inventó en local (la nota en `.env.example` indica que debe coincidir con el VPS); y el historial Git no se reescribió (solo hay un commit inicial y su reconstrucción por sprint sería artificial). S9–S11 permanecen fuera de alcance.

## 08. Fuentes

| Fuente | Uso |
|---|---|
| `_Documentos_Sistema/Plan_de_Trabajo_para_Desarrollar_la_Aplicacion.md` | Definición y entregables de S0–S11 |
| `_Documentos_Sistema/Informe_de_Ejecucion_del_Sprint_0.md` a `..._8.md` | Backlog ejecutado y evidencia por sprint |
| `_Documentos_Sistema/Informe_de_Auditoria_S1_S8.md` | Contraste previo y hallazgo RLS corregido |
| `_Aplicacion_ORION/supabase/migrations/0000`–`0019` | Migraciones aplicadas |
| `_Aplicacion_ORION/supabase/tests`, `tests/sql` | Suites pgTAP e invariantes |
| `_Aplicacion_ORION/app`, `lib`, `proxy.ts` | Rutas, pantallas, reglas y guardas |
| `_Aplicacion_ORION/.github/workflows/ci.yml`, `Dockerfile`, `scripts/entrypoint.sh` | Pipeline, imagen y crons |
| `_Aplicacion_ORION/docs/ROUTES.md`, `docs/CRM_Integration_Spec.md` | Mapa de rutas y contrato CRM |
| Verificación en vivo (`npm run verify` y curl a producción), 25/11/2026 | Evidencia reproducida en esta auditoría |

---
*Fin del informe · Auditoría S0–S8 · Plataforma ORIÓN · 25 de noviembre de 2026*
