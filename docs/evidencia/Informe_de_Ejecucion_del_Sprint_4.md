# Informe de Ejecución del Sprint 4 — ORIÓN
**Versión:** 1.0 · **Fecha:** 24 de noviembre de 2026
**Sprint:** S4 · Intranet base (semana 5)
**Caso de uso:** UC-10 · Gestión documental y publicación
**Procesos:** P-01 a P-04
**Entregable:** Portal interno operativo
**Código fuente:** `_Aplicacion_ORION`

> Estado: backlog S4 implementado, **desplegado en el VPS** (`orion-web:v3`,
> `/api/health` → `sprint: S4`); migración `0013` aplicada con pgTAP 10/10 y
> comprobación REST. Bucket `orion-documents` creado vía Storage API.
> `SMTP_PASS` configurada y verificada; las credenciales del CRM siguen pendientes de S3.

## 00. Guía de lectura
| Sección | Contenido |
|---|---|
| 01 | Objetivo y backlog |
| 02 | Pantallas, rutas y controles |
| 03 | Base de datos y seguridad |
| 04 | Verificación |
| 05 | Pendientes y riesgos |
| 06 | Fuentes |

## 01. Objetivo y backlog
Panel, gestor documental, actas, matriz RACI e inventario (P-01 a P-04),
manteniendo la defensa en profundidad de S1: `getClaims()`, `aal2` y RLS.

| ID | Ítem | Detalle | Estado |
|---|---|---|---|
| S4-01 | Panel de intranet | WF-13: KPIs de `vw_client_summary`, expedientes de `vw_pending_kyc` y accesos | Completado |
| S4-02 | Operaciones | WF-14: `/intranet/operaciones` con posiciones, órdenes y conciliación | Completado |
| S4-03 | Gestor documental | WF-16/17: altas versionadas, aprobación y trazabilidad en `audit_log` | Completado (metadatos) |
| S4-04 | Actas, RACI e inventario | P-01 a P-04: matriz RACI e inventario publicados en la intranet | Completado |
| S4-05 | RLS de perfiles | Política `profiles_read_self_or_internal` y RPC de documentos (migración `0013`) | Completado y aplicado en VPS |
| S4-06 | Pruebas y DoD | 9 pruebas nuevas, aserciones SQL, prueba funcional de RPC y build | Completado |

## 02. Pantallas, rutas y controles
| Ruta | Función | Origen de datos |
|---|---|---|
| `/intranet` | Panel con clientes, AUM, TWR medio y expedientes pendientes | `app.vw_client_summary`, `app.vw_pending_kyc` |
| `/intranet/operaciones` | Órdenes, posiciones y conciliación diaria | `app.orders`, `app.positions`, `app.vw_daily_reconciliation` |
| `/intranet/documentos` | Versiones, aprobación, matriz RACI e inventario | `app.documents` + datos de dominio |
| `POST /api/intranet/documentos` | Alta versionada de documentos | `app.register_document` |
| `POST /api/intranet/documentos/[id]/aprobar` | Aprobación restringida | `app.approve_document` |

- Todas las páginas son `dynamic = "force-dynamic"`, `noindex` heredado del layout
  `(portal)` y cabeceras anti-caché propagadas por `proxy.ts`.
- Las consultas usan el cliente SSR por petición; los datos los filtra RLS, no la UI.
- Doble validación en escrituras: `requireRole()` en el Route Handler y
  `private.has_good_role()` dentro de la RPC `SECURITY DEFINER`.
- Los eventos de registro y aprobación se escriben en `audit.audit_log`
  (best-effort, con `SUPABASE_SERVICE_ROLE_KEY`, nunca versionada).

## 03. Base de datos y seguridad
| Objeto | Cambio |
|---|---|
| `app.profiles` | Nueva política de lectura: propio perfil o roles internos. RLS ya estaba activo desde S2. |
| `app.documents` | Columnas `approved`, `approved_by`, `approved_at`; índice único `(path, version)`. |
| `app.register_document` | `SECURITY DEFINER`, valida ruta, bloquea filas y asigna versión atómica. |
| `app.approve_document` | `SECURITY DEFINER`, exige rol interno y aprovisiona el perfil del aprobador desde los claims. |
| `scripts/local_auth_stub.sql` | Stub de `auth` para aplicar todas las migraciones en Postgres vanilla sin Docker. |

## 04. Verificación
| Comando / control | Resultado |
|---|---|
| `npm run verify` | Lint, tipos, **52/52 pruebas** y build con **25 rutas** + Proxy |
| `bash scripts/local-db.sh` | Migraciones `0000`–`0013` aplicadas; invariantes base, S2 y S4 en verde |
| RPC en BD local | Ruta inválida → `invalid_path`; versiones 1 y 2; `client` → `forbidden`; `compliance` → `ok`, `approved=true` |
| Guardas HTTP | `/intranet`, `/intranet/operaciones` y `/intranet/documentos` → 303 a `/login` sin sesión |
| APIs internas | `POST /api/intranet/documentos` sin sesión → 401; `GET` → 405 |
| Migración en el VPS | `0013` aplicada por SSH/`docker exec psql`; pgTAP S4 **10 ok / 0 not ok**; REST `42703` → `200` |
| Storage en el VPS | Bucket `orion-documents` creado; subida → enlace firmado → descarga → limpieza, HTTP 200 en todas |
| APIs de archivos | `upload` y `url` sin sesión → 401 |
| Despliegue | Imagen `orion-web:v3` construida en el VPS y publicada; health `sprint: S4`; rutas públicas 200 y zonas privadas 303/401 |

## 05. Pendientes y riesgos
| Ítem | Situación | Acción |
|---|---|---|
| Migración `0013` en el VPS | Resuelta: aplicada el 25/11/2026, política y columnas verificadas | Sin acción; procedimiento en `docs/S4_Despliegue_VPS.md` |
| Carga de archivos | Resuelta: bucket privado creado vía Storage API, subida y enlaces firmados verificados | Sin acción; no se exponen políticas `storage.objects` |
| `SMTP_PASS` | Resuelta el 25/11/2026: envío real verificado (`sent`) | Sin acción |
| Conciliación SAB | La vista usa órdenes aprobadas como aproximación | Sustituir por importación real en S6 |
| Aprobación KYC | El panel es solo lectura | Flujo completo en S5 |
| CRM | Pendiente desde S3 | `CRM_API_URL`/`CRM_API_TOKEN` del área de CRM |
| Heredados | Google Client Secret y re-enrolamiento TOTP | Acciones externas del propietario |

## 06. Fuentes y anexos
| Fuente | Uso |
|---|---|
| Plan de Trabajo para Desarrollar la Aplicación | Definición de S4, UC-10 y P-01 a P-04 |
| `docs/ROUTES.md` | Mapa de rutas actualizado a S4 |
| `supabase/migrations/0013_s4_intranet.sql` | RLS de perfiles y RPC de documentos |
| `supabase/tests/s4.sql`, `tests/sql/s4_assert.sql` | pgTAP e invariantes SQL |
| `lib/domain/intranet.ts`, `lib/domain/documentos.ts` | Reglas puras y sus 9 pruebas |

---
*Fin del informe · Sprint 4 · Plataforma ORIÓN · 24 de noviembre de 2026*
