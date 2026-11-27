# ORIÓN · Plataforma (Sprints 0–10)

**Estado:** MVP S0 a S8 **cerrado** (`Acta_de_Cierre_MVP_S0_S8.md`) · S9 **parcial** (CRM/SAB/ERP/SUNAT pendientes de credenciales; `docs/S9_Integration_Spec.md`) · S10 **ejecutado** con informe de calidad (`docs/evidencia/Informe_de_Ejecucion_del_Sprint_10.md`) · S11 **parcialmente ejecutado** (`docs/S11_Ejecucion.md`). Imagen actual: **`orion-web:v21`** (CSP con nonce, accesibilidad, rediseño S12–S16, contenido validado, tarjetas ilustradas, OAuth con dominios permitidos, redirects post-login corregidos, diagnóstico de MFA y variables públicas de Supabase inyectadas en el build; versiones anteriores conservadas para rollback). Web pública en `https://orion-web-0db515-62-72-8-25.sslip.io`.

**Versión:** desde S10, `package.json` declara `0.10.0-sprint10` y `/api/health` responde `sprint: S10`. Los documentos de despliegues anteriores conservan el valor de `sprint` vigente en su fecha; no son una contradicción.

**Trazabilidad:** los hitos están etiquetados en Git como `s0-s8`, `s9`, `s10` y `s10-auditoria`. Las evidencias antes externas están copiadas en `docs/evidencia/`. El trabajo diferido se planifica en `docs/S11_Plan.md`, se secuencia en `docs/S11_Plan_Ejecucion.md` y su avance se registra en `docs/S11_Ejecucion.md` (S11 parcialmente ejecutado; S11-04 diferido a la espera de credenciales externas).

**Tutorial:** edición S11 actualizada (`docs/S11_Tutorial_Interactivo.md`): 25 capítulos, voz Mónica, video e HTML versionados en `docs/evidencia/` y copiados en `../_Documentos_Sistema/`.

**Pruebas:** `npm test` (174 pasadas + 6 omitidas por credenciales externas = 180) · `npm run test:s10` (80 pasadas + 6 omitidas = 86) · `npm run verify` (lint, tipos, pruebas y build).
**Stack:** Next.js 16 App Router · React 19 · Tailwind CSS 4 · Supabase autoalojado en VPS Hostinger.

## 1. Requisitos previos

- Node.js 24 (ver `.nvmrc`; Next.js 16 exige ≥ 20.9).
- npm 11+.
- Docker Compose en el VPS (en local se puede usar Postgres nativo con `scripts/local-db.sh`).
- `psql` para verificar migraciones.

## 2. Arranque local

```bash
cp .env.example .env.local      # Next.js
cp .env.example .env            # Docker Compose
npm install
npm run dev                     # http://127.0.0.1:3000
```

Verificación operativa: `GET /api/health` devuelve JSON con `status: "ok"` y
`Cache-Control: private, no-store`.

Rutas de Sprint 1:

| Ruta | Función |
|---|---|
| `/login` | Acceso institucional (Google OAuth + correo), WF-07 |
| `/auth/callback` | Intercambio PKCE y enrutamiento por `app_metadata.role` |
| `/mfa` | Gate TOTP: enrolamiento o challenge según factores |
| `/auth/logout` | Cierre de sesión y revocación de cookies |
| `/portal`, `/intranet`, `/extranet` | Zonas protegidas con `aal2` |

Rutas públicas de Sprint 3:

| Ruta | Función |
|---|---|
| `/` | Portada institucional desde `content.vw_public_pages` |
| `/institucional` | Quiénes somos, objeto social y sede |
| `/educacion` | Biblioteca con categorías y filtro (sin recomendaciones) |
| `/seminarios` | Agenda, cupos y formulario UC-02 |
| `/legal` | Aviso, privacidad y reclamaciones versionados |
| `/api/seminarios` | Alta atómica vía `content.register_for_event` |

Rutas de Sprint 4 (intranet base):

| Ruta | Función |
|---|---|
| `/intranet` | Panel WF-13: KPIs y expedientes pendientes desde vistas `security_invoker` |
| `/intranet/operaciones` | WF-14: posiciones, órdenes y conciliación diaria |
| `/intranet/documentos` | Gestor versionado, aprobación, matriz RACI e inventario (P-01 a P-04) |
| `POST /api/intranet/documentos` | Alta atómica vía `app.register_document` (roles internos) |
| `POST /api/intranet/documentos/[id]/aprobar` | Aprobación vía `app.approve_document` (admin/compliance/operations) |

Rutas de Sprint 5 (KYC y cumplimiento):

| Ruta | Función |
|---|---|
| `/intranet/cumplimiento` | WF-15: alta KYC, DJ patrimonio, checklist GAFI/OFAC y aprobación/rechazo |
| `POST /api/intranet/kyc` | Alta vía `app.submit_kyc` + evidencia en `orion-documents` |
| `POST /api/intranet/kyc/[id]/revisar` | Aprobación/rechazo vía `app.review_kyc` (exige `aal2`) |

Rutas de Sprint 6 (PMS y conciliación):

| Ruta | Función |
|---|---|
| `/intranet/operaciones` | WF-14: importar CSV SAB, ver conciliación real, TWR compuesto y bloqueos |
| `POST /api/intranet/sab/importar` | Importación idempotente del extracto (`app.import_sab_extract`) |
| `POST /api/intranet/sab/reconcile` | Snapshot diario a las 07:50 (`app.snapshot_reconciliation`) |
| `POST /api/intranet/sab/sync` | Descarga automática del extracto SAB (INT-05, cron 07:30) |

Rutas de Sprint 7 (extranet del cliente):

| Ruta | Función |
|---|---|
| `/extranet` | Inicio del titular con resumen propio |
| `/extranet/cartera` | UC-05: cartera, TWR y distribución con RLS por `client_id` |
| `/extranet/estados` | UC-06: reportes aprobados y descarga PDF con marca de agua |
| `/extranet/documentos` | Documentos del titular con enlaces firmados |
| `POST /api/intranet/reportes/[id]/aprobar` | Aprobación de cierres por roles internos |

Rutas de Sprint 8 (firma, pagarés y soporte):

| Ruta | Función |
|---|---|
| `/extranet/pagares` | Consulta de pagarés, interés y retención PDT 0617 (UC-07) |
| `/extranet/documentos/firma` | Firma digital de mandato (UC-08) |
| `/extranet/soporte` | Alta de tickets de incidencias (UC-11) |
| `/intranet/tesoreria` | Gestión de vencimientos de pagaré (UC-12) |

> Migración `0018_s8_support_tickets.sql` aplicada en el VPS con pgTAP 7/7.
> Detalle en `docs/evidencia/Informe_de_Ejecucion_del_Sprint_8.md`.

> Migración `0016_s7_extranet.sql` aplicada con pgTAP 8/8. Detalle en
> `docs/evidencia/Informe_de_Ejecucion_del_Sprint_7.md`.

> Migración `0015_s6_pms.sql` aplicada en el VPS con pgTAP 9/9. Detalle en
> `docs/evidencia/Informe_de_Ejecucion_del_Sprint_6.md`.

> Migración `0014_s5_kyc.sql` aplicada en el VPS con pgTAP 8/8. Detalle en
> `docs/evidencia/Informe_de_Ejecucion_del_Sprint_5.md`.
| `POST /api/intranet/documentos/upload` | Subida al bucket privado + registro atómico |
| `GET /api/intranet/documentos/[id]/url` | Enlace firmado de descarga (1 hora) |

> Migración `0013_s4_intranet.sql`: política de lectura de `app.profiles` y RPC del
> gestor documental. Verificada en local y **aplicada en el VPS** (pgTAP S4 10/10).
> El bucket privado `orion-documents` ya fue creado vía Storage API (subida,
> descarga con enlace firmado y limpieza probados). Detalle en
> `docs/S4_Despliegue_VPS.md` y `docs/evidencia/Informe_de_Ejecucion_del_Sprint_4.md`.

## 3. Despliegue en el VPS (Hostinger)

```bash
# 1. Generar secretos en el VPS (nunca versionarlos)
openssl rand -base64 48
# 2. Completar .env: JWT, claves API, SMTP y credenciales de Google OAuth
docker compose up -d --build
docker compose ps
```

El edge `nginx` termina TLS (Let's Encrypt), enruta `/auth/v1`, `/rest/v1` y
`/storage/v1` hacia Kong y el resto hacia la app Next.js. Studio queda detrás
de la red interna; no publicar el puerto 54323.

Para Google OAuth, cargar el `client_id`/`secret` de Google Cloud en `.env` y
registrar `https://<dominio>/auth/v1/callback` como URI de redirección autorizada.

## 4. Base de datos

- **S0:** esquemas `content`, `app`, `audit`, `private`, roles y `audit.audit_log`.
- **S1:** `0004_auth_claims.sql` ajusta los helpers RLS para leer el custom claim
  `app_role`, y `supabase/hooks/custom_access_token.sql` inyecta `app_role` y
  `client_id` desde `app_metadata` en cada JWT.
- **S2:** `0005`–`0008` crean 13 tablas de negocio, 10 policies RLS, 5 vistas
  `security_invoker` y la extensión pgTAP. `scripts/sprint2_full_sql.sql` es el
  SQL completo aplicado en el VPS; `supabase/tests/s2.sql` y
  `tests/sql/s2_assert.sql` verifican el modelo.
- **S3:** `0009` crea `content.event_registrations` (RLS sin política, sin acceso
  directo) y las funciones `content.register_for_event` / `content.event_availability`.
  `0010` carga contenido semilla de páginas y un evento. `supabase/tests/s3.sql`
  cubre consentimiento, duplicados, aforo y lista de espera. PostgREST expone
  `app` y `content` además de los esquemas base.

```bash
# Opción A: Postgres local temporal (sin Docker)
bash scripts/local-db.sh

# Opción B: contra el contenedor / VPS
DATABASE_URL=postgresql://postgres:***@127.0.0.1:5432/postgres npm run db:test

# Opción C: hook de GoTrue en el VPS
psql "$DATABASE_URL" -f supabase/hooks/custom_access_token.sql
```

## 5. Pipeline

```bash
npm run verify   # lint + typecheck + test + build
```

El workflow `.github/workflows/ci.yml` ejecuta lo anterior y, en un segundo job,
aplica migraciones, verifica invariantes y corre pgTAP.

## 6. Convenciones de seguridad

- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` es pública; `SUPABASE_SERVICE_ROLE_KEY` solo en servidor (nunca con prefijo `NEXT_PUBLIC_`).
- `proxy.ts` (Next.js 16) renueva el token, aplica las guardas de ruta y propaga `cache-control`, `expires` y `pragma`. En Next.js 15 o anterior se renombra a `middleware.ts`.
- Verificar identidad con `supabase.auth.getClaims()`; **nunca** confiar en `getSession()` en código de servidor.
- El claim `role` del JWT es el rol de BD (`authenticated`). El rol de negocio vive en `app_metadata.role` y se propaga como `app_role` mediante el hook; `lib/auth/claims.ts` consulta `getUser()` como respaldo.
- MFA TOTP obligatorio para intranet y extranet: las guardas exigen `aal2`.
- Sin ISR en rutas privadas; usar `dynamic = "force-dynamic"` y `Cache-Control: private, no-store`.
- No existe botón de pago ni captación pública: los pagarés se liquidan por transferencia bancaria fuera de la plataforma.

## 7. Estructura

```
app/(auth)/           Login y gate MFA (WF-07)
app/(portal)/         Intranet, extranet y dispatcher por rol
app/auth/callback/    Intercambio PKCE (Route Handler)
app/auth/logout/      Cierre de sesión (Route Handler)
lib/auth/             claims, redirect, mfa, guards, audit + pruebas
lib/supabase/         clientes browser, servidor, admin, callback y proxy
lib/domain/           reglas de cálculo con pruebas unitarias
supabase/migrations/  SQL versionado (0000 a 0004)
supabase/hooks/       custom access token hook de GoTrue
supabase/tests/       pruebas pgTAP
tests/sql/            verificación SQL sin dependencias
config/, nginx/       gateway y edge
scripts/              utilidades de base de datos y Kong
docs/ROUTES.md        mapeo WF → ruta → sprint
```

## 8. Criterios de aceptación

### Sprint 0 · infraestructura y pipeline verdes

| Criterio | Evidencia |
|---|---|
| App Router y Tailwind con tokens cobalto | `app/layout.tsx`, `app/globals.css`, build |
| Clientes `@supabase/ssr` y renovación por proxy | `lib/supabase/*`, `proxy.ts` |
| Docker Compose del stack y del edge | `docker-compose.yml`, `nginx/conf.d/orion.conf` |
| Migraciones base versionadas | `supabase/migrations/*.sql`, `db-test.sh` |
| CI con lint, tipos, pruebas y build | `.github/workflows/ci.yml` |
| Variables de entorno documentadas | `.env.example`, README |

### Sprint 1 · login único funcionando

| Criterio (UC-01) | Evidencia |
|---|---|
| Google OAuth + PKCE | `login-form.tsx`, `/auth/callback` |
| Callback con intercambio de código | `app/auth/callback/route.ts` |
| Rol desde `app_metadata` | `custom_access_token.sql`, `0004_auth_claims.sql` |
| Rutas protegidas con `getClaims()` | `proxy.ts`, `lib/auth/guards.ts`, `(portal)/layout.tsx` |
| MFA TOTP (enrolamiento y challenge) | `app/(auth)/mfa/*`, `lib/auth/mfa.ts` |
| Mensaje de cuenta no aprovisionada | `/login?error=no_aprovisionado` |
| Auditoría de login/logout | `lib/auth/audit.ts` |
| Pruebas automatizadas | 23 pruebas Vitest + invariantes SQL |

## 9. Integración con el VPS (S1-10)

Estado verificado contra `orionfinanceassets-supabase-0db515-62-72-8-25.sslip.io`:

- Migraciones `0000`–`0004` y hook aplicados en la base del stack Supabase de Dokploy
  (`scripts/sprint1_full_sql.sql`, 5/5 verificaciones en `OK`).
- HTTPS activado en el dominio (Let's Encrypt); HTTP redirige 301 a HTTPS.
- GoTrue con `GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_ENABLED=true`. El hook devuelve
  `{"claims": {...}}` — los claims añadidos al `event` directamente se descartan.
- Comprobación real con usuario temporal: JWT con `app_role=compliance` y
  `client_id`; el usuario fue eliminado después de la prueba.
- `.env.local` apunta al gateway HTTPS del VPS.

### Configuración de SSO aplicada en el VPS

- Proveedor Google activo: `GOTRUE_EXTERNAL_GOOGLE_ENABLED=true`, Client ID y
  Secret cargados, y `GOTRUE_EXTERNAL_GOOGLE_REDIRECT_URI` fijado literalmente
  en el compose (la interpolación desde `.env` no lo propagaba).
- `GET /auth/v1/authorize?provider=google` → **302** a Google con
  `redirect_uri=https://…/auth/v1/callback`.
- Registro público y correo desactivados: `disable_signup=true`, `email=false`.
- `SITE_URL=https://…`, `API_EXTERNAL_URL=https://…/auth/v1` y
  `ADDITIONAL_REDIRECT_URLS` con el dominio HTTPS y `http://localhost:3000/**`.
- Usuario de prueba aprovisionado: `jcuellarv1966@gmail.com`, `app_metadata.role=admin`.
- Prueba integral: sesión `aal1` → guardas redirigen a `/mfa?next=…`;
  enrolamiento TOTP + verificación → `aal2` → `/intranet` y `/extranet` devuelven
  200. Factor TOTP y sesiones de la prueba fueron eliminados; no quedan
  factores ni usuarios temporales.

Rotación ejecutada (24/11/2026): `JWT_SECRET`, `ANON_KEY`, `SERVICE_ROLE_KEY`,
claves `sb_publishable_*`/`sb_secret_*`, `DASHBOARD_PASSWORD` y
`POSTGRES_PASSWORD` fueron regeneradas en el VPS y en `.env.local`. Las claves
anteriores quedan rechazadas (401), la contraseña anterior de Postgres ya no
supera autenticación SCRAM y las sesiones emitidas con el secreto anterior
quedaron invalidadas. `POSTGRES_PASSWORD` se rotó como `supabase_admin` desde el
terminal root del contenedor `db`: Studio conecta como `postgres`, que no es
superusuario. El factor TOTP de la prueba también se eliminó, así que el próximo
login genera una clave nueva.

Pendiente fuera de este repositorio:
- La URI `https://orionfinanceassets-supabase-0db515-62-72-8-25.sslip.io/auth/v1/callback`
  ya está registrada en el cliente OAuth de Google Cloud. El Google Client Secret
  se conservó a petición del propietario, pese a haber quedado expuesto.
- Borrar la cuenta antigua de la app autenticadora y enrolar de nuevo TOTP con la
  clave que muestre el próximo login.
- `SMTP_PASS` completado y verificado: correo de prueba enviado desde el worker
  (`app.notification_outbox` → `sent`) usando la app password de Gmail.

Nota operativa: desde la Mac `npm run db:migrate`/`db:test` apuntan a
`127.0.0.1:54322` y no hay Docker local. Para el VPS usar Studio SQL (pg-meta) o
el terminal del contenedor `db`, como se hizo en S2.

## 6. Web pública · Sprint 3 (S3-01 a S3-07)

- El grupo `(public)` tiene layout, navegación y pie propios. El layout raíz
  solo aporta `html`/`body`; `(auth)` y `(portal)` conservan sus cabeceras.
- El formulario de seminarios pide **solo nombre, correo y consentimiento**.
  El botón permanece deshabilitado sin la casilla y nunca solicita datos
  patrimoniales. El aviso "Solo fines educativos" está siempre presente.
- La escritura la hace `content.register_for_event` (SECURITY DEFINER) con
  bloqueo de fila: decide entre `confirmed` y `waitlist` de forma atómica.
  La tabla no expone acceso directo a `anon`/`authenticated`.
- Verificación: pgTAP S2 24/24 y S3 13/13; `npm run verify` en verde
  (28 pruebas, 15 rutas).

Cerrado del Sprint 3: correo de confirmación verificado con envío real,
indexación pública activa y Next.js publicado. CRM (INT-02) sigue pendiente de
credenciales externas (`CRM_API_URL` / `CRM_API_TOKEN`).

Cierre documental: `docs/evidencia/Informe_de_Ejecucion_del_Sprint_3_v1_2.pdf`
y su versión editable `Informe_de_Ejecucion_del_Sprint_3.md`. Los generadores
reproducibles son `generate_informe_sprint3.py` (v1.0),
`generate_informe_sprint3_v1_1.py` (v1.1) y `generate_informe_sprint3_v1_2.py`
(v1.2) en `../_Scripts_De_Maquetacion/`.

Integraciones (S3-08/S3-09):

| Ruta / módulo | Función |
|---|---|
| `app.notification_outbox` | Cola FR-X04 con reintentos; sin acceso para `anon` |
| `POST /api/integrations/dispatch` | Worker SMTP (INT-06) y CRM (INT-02), protegido por `CRON_SECRET` |
| `POST /api/crm/webhook` | Webhook entrante firmado HMAC-SHA256 (INT-02) |

> Contrato para un CRM interno u otro proveedor: `docs/CRM_Integration_Spec.md`.
| `app/robots.ts`, `app/sitemap.ts` | Indexación pública; zonas `(auth)` y `(portal)` en `noindex` |

Verificación ampliada: **42/42 pruebas**, build con **19 rutas**, pgTAP S2 24/24,
S3 13/13 y S3 integraciones 11/11. El worker y el webhook se probaron contra la
BD real del VPS (reintentos, firma válida e inválida).

El despliegue en vivo y su verificación están documentados en
`docs/S3_Despliegue_VPS.md`. `CRON_SECRET` y `CRM_WEBHOOK_SECRET` ya están
configurados y el worker se ejecuta cada 15 minutos mediante `crond` en el
contenedor. El correo de confirmación (INT-06, `SMTP_PASS`) quedó verificado con envío
real; siguen pendientes únicamente las credenciales del CRM
(`CRM_API_URL` / `CRM_API_TOKEN`). Mientras tanto, los eventos CRM quedan
encolados en `app.notification_outbox` y se reintentan.
# orion-finance-assets
