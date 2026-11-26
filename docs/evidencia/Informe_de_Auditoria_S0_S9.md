# Auditoría de avance efectivo · Sprints 00 al 09 — ORIÓN

**Fecha:** 26 de noviembre de 2026
**Alcance:** S0 a S9 (MVP + integraciones parciales)
**Método:** contraste del Plan de Trabajo, los informes de ejecución, las actas de cierre, el código fuente, las migraciones, las rutas, los pipelines y el estado de producción, con reproducción de las verificaciones locales y consultas HTTP al VPS
**Código fuente:** `_Aplicacion_ORION`
> Este informe consolida y actualiza `Informe_de_Auditoria_S0_S8.md`, `Informe_de_Auditoria_S1_S8.md` e `Informe_de_Ejecucion_del_Sprint_9.md`. Es el informe de referencia para el rango completo S0–S9.

## 00. Guía de lectura

| Sección | Contenido |
|---|---|
| 01 | Conclusión general |
| 02 | Verificación ejecutada en esta auditoría |
| 03 | Avance detallado por sprint (ejecutado vs. pendiente) |
| 04 | Inventario de pendientes |
| 05 | Hallazgos y correcciones acumuladas |
| 06 | Recomendación de cierre y siguiente paso |
| 07 | Limitaciones del alcance |
| 08 | Fuentes |

## 01. Conclusión general

| Bloque | Situación |
|---|---|
| **MVP (S0–S8)** | **Cerrado** mediante `Acta_de_Cierre_MVP_S0_S8.md`: 71/71 ítems ejecutados (uno, S3-09, en estado «preparado» por credenciales externas). Sin tareas funcionales pendientes. |
| **Sprint 9 (integraciones)** | **Parcial**: 11/15 ítems completados. Adaptadores, gobernanza P-11, endpoints ERP/SUNAT, migración `0021` e imagen `v12` desplegados; 4 ítems pendientes (3 credenciales externas + cierre del sprint). |
| **Total S0–S9** | **82/85 ítems completados** · 3 pendientes externos · 1 pendiente de cierre. |

Indicadores verificados hoy:

| Indicador | Resultado observado |
|---|---|
| Backlog | S0 10/10 · S1 10/10 · S2 10/10 · S3 12/12 (1 preparado) · S4 6/6 · S5 6/6 · S6 6/6 · S7 6/6 · S8 5/5 · S9 11/15 |
| Migraciones | 22 archivos: `0000`–`0021` (incluye correctivas `0019` y `0020`) |
| Rutas | 43 archivos `page.tsx`/`route.ts` + `robots.ts`/`sitemap.ts`; Proxy activo; 45 entradas en el build |
| Pruebas unitarias | 22 archivos / **94/94 pruebas** en verde |
| Pruebas SQL | 10 suites pgTAP (**111/111**) y 8 invariantes (`*_assert.sql`), ejecutadas en el VPS |
| Pipeline | `npm run verify`: lint 0 errores/0 advertencias · typecheck OK · 94/94 · build OK |
| Producción | Imagen `orion-web:v12`; `/api/health` → `sprint: S8`, `environment: production`; `/` 200; `/intranet` 303; `/seminarios` 200 |
| Historial Git | 4 commits (`first commit`, cierre MVP S0–S8, S9 ERP/SUNAT, script de tutorial) — antes solo había 1 |

> El valor `sprint: S8` y la versión `0.8.0-sprint8` son **coherentes** con el estado real: S9 no está cerrado porque faltan credenciales externas.

## 02. Verificación ejecutada en esta auditoría

| Comando / control | Resultado observado (26/11/2026) |
|---|---|
| `npm run lint` | 0 errores, 0 advertencias |
| `npm run typecheck` | `tsc --noEmit` sin errores |
| `npm test` | 22 archivos, **94/94** pruebas en verde |
| `npm run build` | Correcto; build con Proxy y 45 entradas en el manifiesto |
| Migraciones en repositorio | `0000`–`0021` presentes (22) |
| Conteo de rutas | 43 `page.tsx`/`route.ts` + `robots.ts`/`sitemap.ts` |
| `curl https://…/api/health` | `{"status":"ok","service":"orion-plataforma","sprint":"S8","environment":"production",…}` |
| `curl /`, `/seminarios`, `/intranet` | 200, 200, 303 (redirección a `/login`) |
| `.env.local` local | `CRON_SECRET` y `SMTP_PASS` configurados; `CRM_API_URL`, `CRM_API_TOKEN`, `CRM_WEBHOOK_SECRET` vacíos; sin variables `SAB_*`, `ERP_*` ni `SUNAT_*` |
| `git log --oneline` | 4 commits; la trazabilidad por sprint ya no depende de un único commit inicial |
| Acceso SSH al VPS (26/11/2026) | 17 contenedores activos; `orion-web:v12` en producción; stack Supabase healthy |
| Verificación directa en BD | 15 tablas base + 5 vistas en `app`; solo `mandates_client_read`/`mandates_staff_manage` y `notifications_client_read`/`notifications_staff_manage`; trigger `kyc_dj_vigente` activo; constraint `notification_outbox_kind_check`, columnas `correlation_id`/`event_id` y sus 2 índices; 0 filas de prueba `AUD-DJ-VIG` |
| pgTAP en el VPS (con `rollback`) | 10 suites, **111/111** en verde: base 11, S2 24, S3 13, S3-integraciones 11, S4 10, S5 10, S6 9, S7 8, S8-RLS 8, S8-tickets 7. 8 invariantes SQL sin errores |
| Cron en `orion-web` | `*/15` dispatch, `50 7` reconciliación, `30 7` sync SAB; secreto verificado sin exponerlo |
| Variables en el contenedor web | `CRM_API_URL`/`CRM_API_TOKEN` longitud 0; `CRM_WEBHOOK_SECRET`/`CRON_SECRET` configurados; ausentes `SAB_*`, `ERP_*`, `SUNAT_*` |
| Control de migraciones en el VPS | **No existe** `supabase_migrations.schema_migrations`; el historial se contrasta con los 22 archivos del repositorio y los informes de despliegue |

## 03. Avance detallado por sprint

### S0 · Preparación y cimientos — 10/10 (completado)

| ID | Tarea | Estado |
|---|---|---|
| S0-01 | Repositorio y toolchain (Node, TS estricto, ESLint, Vitest) | Completado |
| S0-02 | App Router, layout y health check | Completado |
| S0-03 | Tokens cobalto con Tailwind v4 `@theme` | Completado |
| S0-04 | Clientes Supabase SSR (browser, servidor, admin, proxy) | Completado |
| S0-05 | Proxy de sesión con `getClaims()` y anti-caché | Completado |
| S0-06 | Migraciones base: esquemas, roles, helpers y auditoría (`0000`–`0003`) | Completado |
| S0-07 | Docker Compose, Kong y nginx edge | Completado |
| S0-08 | CI/CD con lint, tipos, pruebas, build y SQL/pgTAP | Completado |
| S0-09 | Documentación: README, `.env.example`, mapa WF→sprint | Completado |
| S0-10 | Despliegue en VPS Hostinger/Dokploy con HTTPS | Completado (verificado en S1) |

### S1 · Identidad y SSO — 10/10 (completado)

| ID | Tarea | Estado |
|---|---|---|
| S1-01 | Rol funcional en el JWT (`app_role`/`client_id`) | Completado |
| S1-02 | Pantalla de acceso (WF-07, OAuth + PKCE y correo) | Completado |
| S1-03 | Callback OAuth y `safeNextPath()` | Completado |
| S1-04 | Guardas de ruta (`proxy.ts` + layout `(portal)`) | Completado |
| S1-05 | MFA TOTP (enrolamiento y challenge, exige `aal2`) | Completado |
| S1-06 | Cierre de sesión con auditoría | Completado |
| S1-07 | Zonas protegidas intranet/extranet | Completado |
| S1-08 | Pruebas e invariantes SQL | Completado |
| S1-09 | CI aplica también el hook SQL | Completado |
| S1-10 | Credenciales Google y MFA reales verificadas en VPS | Completado |

### S2 · Esquemas y RLS — 10/10 (completado)

| ID | Tarea | Estado |
|---|---|---|
| S2-01 | Diagnóstico de la BD | Completado |
| S2-02 | Modelo de negocio: 13 tablas + `audit_log` | Completado |
| S2-03 | Retención PDT 0617 como columna generada (5%) | Completado |
| S2-04 | Reglas KYC/órdenes: aprobador distinto y GAFI/OFAC | Completado |
| S2-05 | 10 políticas RLS por rol funcional y `client_id` | Completado |
| S2-06 | 5 vistas `security_invoker = true` | Completado |
| S2-07 | Framework pgTAP 1.3.3 | Completado |
| S2-08 | 24/24 aserciones pgTAP + invariantes | Completado |
| S2-09 | Exposición PostgREST ampliada y stack redesplegado | Completado |
| S2-10 | RLS con JWT reales y limpieza de datos de prueba | Completado |

> Nota: el esquema `client` del diseño se sustituyó por los claims `client_id`/`client_ids`; `profiles`, `mandates` y `notifications` quedaron en denegar por defecto hasta S4, S7 y S9.

### S3 · Web pública — 12/12 (11 completados + 1 preparado)

| ID | Tarea | Estado |
|---|---|---|
| S3-01 | Layout público `(public)` | Completado |
| S3-02 | Portada desde `vw_public_pages` | Completado |
| S3-03 | Institucional | Completado |
| S3-04 | Educación (sin recomendaciones de inversión) | Completado |
| S3-05 | Seminarios y agenda | Completado |
| S3-06 | Formulario UC-02 (nombre, correo, consentimiento) | Completado |
| S3-07 | Alta atómica y aforo (`confirmed`/`waitlist`) | Completado |
| S3-08 | Correo de confirmación y worker SMTP | Completado (envío real verificado) |
| **S3-09** | **CRM INT-02: salida REST y webhook firmado** | **Preparado — pendiente de credenciales** |
| S3-10 | Enlace seguro a `/login` sin botón promocional | Cubierto |
| S3-11 | `robots.txt` y `sitemap.xml` | Completado |
| S3-12 | Publicación en VPS con HTTPS y worker | Completado |

> `CRM_WEBHOOK_SECRET` fue rotado en `v12` y debe entregarse al CRM de forma segura; faltan `CRM_API_URL` y `CRM_API_TOKEN`.

### S4 · Intranet base — 6/6 (completado)

| ID | Tarea | Estado |
|---|---|---|
| S4-01 | Panel WF-13 (KPIs y expedientes) | Completado |
| S4-02 | Operaciones WF-14 | Completado |
| S4-03 | Gestor documental WF-16/17 (metadatos + Storage privado) | Completado |
| S4-04 | Actas, matriz RACI e inventario (P-01 a P-04) | Completado |
| S4-05 | RLS de `profiles` y RPC de documentos | Completado y aplicado en VPS |
| S4-06 | Pruebas y DoD | Completado |

### S5 · KYC y cumplimiento — 6/6 (completado)

| ID | Tarea | Estado |
|---|---|---|
| S5-01 | Pantalla WF-15 `/intranet/cumplimiento` | Completado |
| S5-02 | Alta de expediente y evidencia DJ | Completado |
| S5-03 | Evidencia DJ en bucket privado | Completado |
| S5-04 | Checklist GAFI/OFAC antes de aprobar | Completado |
| S5-05 | Aprobación/rechazo (`aal2`, aprobador distinto) | Completado |
| S5-06 | Panel, pruebas y DoD | Completado |

> Refuerzo posterior a la auditoría: migración `0020` añadió el trigger `kyc_dj_vigente` (DJ ≤ 30 días), aplicado en el VPS el 25/11/2026.

### S6 · PMS y conciliación — 6/6 (completado)

| ID | Tarea | Estado |
|---|---|---|
| S6-01 | Tabla `app.sab_extract` con RLS y unicidad | Completado |
| S6-02 | Importación CSV idempotente | Completado (parser RFC 4180 corregido tras auditoría) |
| S6-03 | Conciliación real PMS vs. custodio | Completado |
| S6-04 | TWR compuesto | Completado |
| S6-05 | Snapshot diario y cron 07:50 | Completado |
| S6-06 | Pantalla, pruebas y DoD | Completado |

### S7 · Extranet cliente — 6/6 (completado)

| ID | Tarea | Estado |
|---|---|---|
| S7-01 | RLS de `app.mandates` | Completado; corregido con `0019` tras la auditoría |
| S7-02 | Inicio `/extranet` | Completado |
| S7-03 | Cartera UC-05 con RLS por `client_id` | Completado |
| S7-04 | Estados UC-06 aprobados, PDF con marca de agua | Completado |
| S7-05 | Documentos con enlace firmado temporal | Completado |
| S7-06 | DoD: pruebas, pgTAP/RLS y build | Completado |

> Adicionalmente se resolvió la RLS de `app.notifications` (migración `0017`), prevista originalmente para S9.

### S8 · Firma, pagarés y soporte — 5/5 (completado)

| ID | Tarea | Estado |
|---|---|---|
| S8-01 | Consulta de pagarés UC-07 | Completado |
| S8-02 | Firma de mandato UC-08 | Completado |
| S8-03 | Tickets de soporte UC-11 | Completado |
| S8-04 | Tesorería UC-12 (vencimientos a 15 días) | Completado |
| S8-05 | Reglas: interés = principal × TEA, retención 5%, sin botón de pago | Completado |

### S9 · Integraciones — 11/15 (parcial; **no cerrado**)

| ID | Ítem | Estado |
|---|---|---|
| S9-01 | Gobernanza P-11 (sobre común, idempotencia, errores, auditoría) | Completado |
| S9-02 | Cola ampliada (`0021`: `erp_sync`, `sunat_invoice`, `correlation_id`, `event_id`) | Completado y aplicado en VPS |
| S9-03 | Adaptador ERP (INT-03), REST con token y timeout | Completado (preparado) |
| S9-04 | Reglas ERP: cinco flujos del plan | Completado |
| S9-05 | `POST /api/intranet/integraciones/erp` (roles + `aal2`) | Completado |
| S9-06 | Adaptador SUNAT (INT-04), emisión con RUC y correlación | Completado (preparado) |
| S9-07 | Reglas SUNAT / PDT 0617 (aprobación y retención 5%) | Completado |
| S9-08 | `POST /api/intranet/integraciones/sunat` (roles + `aal2`) | Completado |
| S9-09 | Worker `dispatch`: SMTP, CRM, ERP y SUNAT con reintentos | Completado |
| S9-10 | Contrato OpenAPI `docs/openapi/s9-integrations.yaml` | Completado (prefijo `/v1` queda como estándar pendiente) |
| **S9-11** | **Credenciales CRM (INT-02)** | **Pendiente externo** |
| **S9-12** | **Credenciales SAB (INT-05)** | **Pendiente externo** |
| **S9-13** | **Credenciales ERP/SUNAT** | **Pendiente externo** |
| S9-14 | Despliegue: imagen `v12` y migración `0021` en VPS | Completado |
| **S9-15** | **Cierre del sprint (health y versión)** | **Pendiente** (depende de S9-11…13) |

> Verificación S9 reproducida: 94/94 pruebas, lint 0/0, build OK, 22 migraciones, 8 invariantes SQL. En producción: `v12` activa, `0021` aplicada, health `S8`/`production`, rutas 200/303/401, worker con `CRON_SECRET` rotado.

## 04. Inventario de pendientes

### 4.1 Bloqueantes para cerrar S9

| Ítem | Origen | Situación actual | Acción requerida |
|---|---|---|---|
| `CRM_API_URL` / `CRM_API_TOKEN` | S3-09, S9-11 | Adaptador, cola y webhook listos; vacíos en local y sin entregar en el VPS. Los eventos `crm_registration` permanecen en `app.notification_outbox` | Entregar URL HTTPS y token de servicio del CRM; contrato en `docs/CRM_Integration_Spec.md` |
| Registro del webhook CRM | S3, S9-11 | ORIÓN generó y rotó `CRM_WEBHOOK_SECRET` en `v12`; HMAC verificado (200 válido / 401 inválido) | Registrar la URL y el secreto rotado en el CRM por canal seguro; ejecutar los 5 criterios de aceptación |
| `SAB_*` | S6 / INT-05, S9-12 | Adaptador SFTP/HTTP, `/api/intranet/sab/sync` y cron 07:30 desplegados; sin credenciales el job omite la descarga (`omitido: true`). Rige la importación manual por CSV | Convenio con las SAB e inyectar `SAB_API_URL`/`SAB_API_TOKEN` o `SAB_HOST`/`SAB_USER`/`SAB_PASSWORD` (o `SAB_PRIVATE_KEY`) y `SAB_REMOTE_PATH`; recrear `orion-web` |
| `ERP_API_URL` / `ERP_API_TOKEN` | S9-13 | Endpoint y adaptador listos; sin credenciales los eventos quedan en cola con reintentos | Inyectar variables en el VPS y recrear contenedor; verificar criterios §5 de `S9_Integration_Spec.md` |
| `SUNAT_API_URL` / `SUNAT_API_TOKEN` / `SUNAT_RUC` | S9-13 | Igual que ERP; emisión y retención informativa PDT 0617 implementadas | Inyectar variables y recrear contenedor |
| Health y versión | S9-15 | `/api/health` reporta `S8`; `package.json` en `0.8.0-sprint8` | Actualizar a `S9` / `0.9.0-sprint9` **solo cuando** las integraciones estén conectadas y verificadas |

### 4.2 Acciones externas del propietario (heredadas de S0/S1)

| Ítem | Situación |
|---|---|
| Google Client Secret | Quedó expuesto en la conversación y se conservó por decisión del propietario; no bloquea el SSO, pero se recomienda rotarlo |
| Re-enrolamiento TOTP | Factor de prueba eliminado; borrar la cuenta antigua de la app autenticadora y enrolar de nuevo |
| Credencial `root` del VPS | Compartida en la conversación para permitir la verificación de esta auditoría; rotar la contraseña después de cerrarla. No se guardó en ningún archivo del proyecto |

### 4.3 Mejoras y deuda técnica no bloqueante

| Ítem | Situación |
|---|---|
| Prefijo `/v1` de la gobernanza P-11 | Estándar documentado; las rutas publicadas siguen bajo `/api`. Pendiente de decisión (no se cambió para no romper rutas) |
| Trazabilidad Git | Mejoró de 1 a 4 commits; aún no hay un commit por sprint, pero el cierre MVP y S9 ya están identificados |
| Secretos rotados | `CRON_SECRET` y `CRM_WEBHOOK_SECRET` cambiados al reconstruir el entorno en `v11`/`v12`; registro en `docs/S9_Despliegue_VPS.md` §2 |
| Rollback | Imagen `v10` disponible; la migración `0021` es aditiva |

### 4.4 Fuera de alcance

S10 (calidad y seguridad: OWASP 2025, Gherkin, accesibilidad WCAG 2.2, pruebas de carga) y S11 (hardening, respaldos, DR, release 1.0) **no están ejecutados** y no cuentan como pendientes de este informe.

## 05. Hallazgos y correcciones acumuladas

| Hallazgo | Sprint/origen | Corrección y verificación |
|---|---|---|
| RLS redundante en `app.mandates`: `0016` + `0017` permitían a un cliente **escribir** sus mandatos (OR de políticas) | S7 | Migración `0019_audit_drop_mandates_read_scoped.sql` aplicada en VPS; invariantes `s7_assert`/`s8_assert` actualizados. Solo quedan `mandates_client_read` y `mandates_staff_manage` |
| DJ vigente Solo por RPC, sin refuerzo en BD | S5 | Migración `0020_s5_dj_vigencia.sql`: trigger `kyc_dj_vigente` aplicado 25/11; pgTAP S5 10/10, 0 filas de prueba |
| Parser CSV sin soporte de comas entre comillas | S6 | `lib/domain/sab.ts` con autómata RFC 4180; prueba añadida (94/94 totales) |
| 6 advertencias de lint y documentación desactualizada | Global | 0 errores/0 advertencias; `package.json` y lockfile a `0.8.0-sprint8`, `.env.example` y `docs/ROUTES.md` actualizados, informe S8 corregido a pgTAP 7/7 |
| `erp.enqueue`/`sunat.enqueue` caían en el `entity` por defecto `app.documents` | S9 | `lib/intranet/audit.ts` los mapea a `app.notification_outbox`; publicado en `v12` |
| El informe S9 afirmaba prefijo `/v1` en OpenAPI, pero las rutas son `/api` | S9 | Redacción corregida; `/v1` queda registrado como estándar pendiente |
| El contexto de build de `v11` incluía `.env.local` | S9 | `v12` excluye `.env.local`/`.env` del contexto; secretos inyectados solo por `--env-file` en el VPS |
| `supabase/tests/s7.sql` seguía comprobando la política obsoleta `mandates_read_scoped`, eliminada por `0019` — 1 fallo real en el VPS | S7 / auditoría S0–S8 | Suite corregida para verificar `mandates_client_read` + `mandates_staff_manage` y la ausencia de la obsoleta; reejecutada en el VPS: **8/8** |
| `supabase/tests/base.sql` abortaba en el test 10: `is(bigint, integer, unknown)` sin cast (`EXIT:3`), por lo que solo corrían 9 de 11 pruebas | Global | Añadido `::int` al `count(*)`; reejecutada en el VPS: **11/11** |
| No hay tabla `supabase_migrations.schema_migrations` en el VPS | Global | No se creó (cambio de BD no autorizado en la auditoría); el seguimiento depende de los 22 archivos del repo y de los informes de despliegue. Queda como deuda técnica de trazabilidad |

**No ejecutadas deliberadamente:** el cambio de `sprint` en `/api/health` y de la versión (S9 no está cerrado); la invención de credenciales locales `CRM_*`/`SAB_*`/`ERP_*`/`SUNAT_*`; la rotación del Google Client Secret y el re-enrolamiento TOTP (acciones del propietario); y la reconstrucción artificial del historial Git por sprint.

## 06. Recomendación de cierre y siguiente paso

1. **No reabrir S0–S8**: el MVP está cerrado por acta y la evidencia de hoy sigue coincidiendo (94/94 pruebas, build, 200/303 en producción).
2. **Para cerrar S9**, en este orden: (1) credenciales CRM + registro del webhook rotado y ejecución de los 5 criterios de `CRM_Integration_Spec.md`; (2) credenciales SAB para activar el cron 07:30; (3) credenciales ERP/SUNAT y verificación de idempotencia/approval_required; (4) actualizar `/api/health` a `S9` y `package.json` a `0.9.0-sprint9`.
3. Tras cerrar S9, abrir S10 (calidad y seguridad) y después S11 (hardening y release 1.0), que son los únicos bloques de trabajo sustantivos que faltan en el roadmap.
4. Acciones de higiene fuera del roadmap: rotar la contraseña `root` del VPS compartida en la conversación y regularizar el control de migraciones en base de datos.

## 07. Limitaciones del alcance

Esta auditoría reprodujo verificaciones locales (lint, tipos, pruebas, build), revisó el código, las migraciones y los contratos, comprobó el estado HTTP de producción y —tras recibir credenciales de acceso— **verificó directamente el VPS por SSH**: contenedores e imagen, base de datos (tablas, vistas, políticas RLS, trigger, cola), las 10 suites pgTAP y los 8 invariantes, el cron y los nombres/longitudes de las variables de entorno. No se imprimieron ni guardaron valores secretos, y las suites pgTAP se ejecutaron en transacción con `rollback`, sin dejar datos de prueba (confirmado: 0 filas `AUD-DJ-VIG`).

Única limitación remanente: el VPS no tiene la tabla `supabase_migrations.schema_migrations`, así que el historial de migraciones se contrasta con los 22 archivos del repositorio y los informes de despliegue (`Acta_de_Cierre_MVP_S0_S8.md` §6 y `docs/S9_Despliegue_VPS.md` §1), no con un registro en base de datos.

## 08. Fuentes

| Fuente | Uso |
|---|---|
| `_Documentos_Sistema/Plan_de_Trabajo_para_Desarrollar_la_Aplicacion.md` | Definición y entregables de S0–S11 |
| `_Documentos_Sistema/Informe_de_Ejecucion_del_Sprint_0.md` … `_8.md` | Backlog ejecutado por sprint |
| `_Documentos_Sistema/Informe_de_Ejecucion_del_Sprint_9.md` | Backlog S9 y estado de integraciones |
| `_Documentos_Sistema/Informe_de_Auditoria_S0_S8.md`, `Informe_de_Auditoria_S1_S8.md` | Contrastes previos y correcciones |
| `_Documentos_Sistema/Acta_de_Cierre_MVP_S0_S8.md` | Decisión de cierre y evidencia de `0020` en VPS |
| `_Aplicacion_ORION/supabase/migrations/0000`–`0021` | Migraciones aplicadas |
| `_Aplicacion_ORION/supabase/tests`, `tests/sql` | Suites pgTAP e invariantes |
| `_Aplicacion_ORION/app`, `lib`, `proxy.ts` | Rutas, pantallas, reglas y guardas |
| `_Aplicacion_ORION/docs/ROUTES.md`, `S9_Integration_Spec.md`, `openapi/s9-integrations.yaml`, `S9_Despliegue_VPS.md` | Mapa de rutas, contratos y despliegue |
| Verificación reproducida y curl a producción, 26/11/2026 | Evidencia técnica de esta auditoría |

---
*Fin del informe · Auditoría S0–S9 · Plataforma ORIÓN · 26 de noviembre de 2026*
