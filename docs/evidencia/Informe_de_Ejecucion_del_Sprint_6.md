# Informe de Ejecución del Sprint 6 — ORIÓN
**Versión:** 1.0 · **Fecha:** 25 de noviembre de 2026
**Sprint:** S6 · PMS y conciliación (semana 7)
**Caso de uso:** UC-09 · **Procesos:** P-05, P-06
**Entregable:** Reportería de inversiones · **Código fuente:** `_Aplicacion_ORION`

> Estado: backlog S6 implementado, migración `0015` aplicada en el VPS con
> pgTAP 9/9 e imagen `orion-web:v5` desplegada (`/api/health` → `sprint: S6`).

## 00. Guía de lectura
| Sección | Contenido |
|---|---|
| 01 | Objetivo y backlog |
| 02 | Pantallas y rutas |
| 03 | Base de datos y seguridad |
| 04 | Verificación |
| 05 | Pendientes y riesgos |
| 06 | Fuentes |

## 01. Objetivo y backlog
Importación del extracto SAB, conciliación real PMS vs custodio, TWR compuesto
y snapshot diario antes de las 08:00 con bloqueo por diferencias.

| ID | Ítem | Detalle | Estado |
|---|---|---|---|
| S6-01 | Tabla `app.sab_extract` | Posiciones del custodio con RLS, índice y unicidad por cliente/instrumento/fecha | Completado |
| S6-02 | Importación SAB | CSV con `client_code,instrument,market_value,captured_at[,quantity]`, upsert idempotente | Completado |
| S6-03 | Conciliación real | `vw_daily_reconciliation` compara PMS contra `sab_extract` (ya no usa órdenes) | Completado |
| S6-04 | TWR compuesto | `vw_client_twr` = `exp(sum(ln(1+r))) - 1`; `vw_client_summary` la consume | Completado |
| S6-05 | Snapshot diario | `app.reconciliation_log` y RPC `app.snapshot_reconciliation`, cron 07:50 | Completado |
| S6-06 | Pantalla y DoD | `/intranet/operaciones` con importador, TWR y bloqueos; 5 pruebas nuevas y build | Completado |

## 02. Pantallas y rutas
| Ruta | Función | Origen de datos |
|---|---|---|
| `/intranet/operaciones` | Importar CSV, ver conciliación, TWR y snapshots | `sab_extract`, `vw_daily_reconciliation`, `vw_client_twr`, `reconciliation_log` |
| `POST /api/intranet/sab/importar` | Importación del extracto | `app.import_sab_extract` · roles internos + `aal2` |
| `POST /api/intranet/sab/reconcile` | Snapshot diario | `app.snapshot_reconciliation` · solo `CRON_SECRET` |

## 03. Base de datos y seguridad
| Objeto | Cambio |
|---|---|
| `app.sab_extract` | RLS con política de lectura interna; escrituras solo por RPC `SECURITY DEFINER`. |
| `app.reconciliation_log` | RLS, política de lectura interna y unicidad por día/cliente. |
| `app.import_sab_extract` | Valida rol y `aal2`, resuelve cliente por UUID o código y aplica upsert; devuelve filas procesadas y errores por fila. |
| `app.snapshot_reconciliation` | Guarda diferencias del día y marca `bloqueado` cuando `abs(diferencia) > 1`. |
| Auditoría | `sab.import` en `audit.audit_log`; el cron usa `CRON_SECRET` y no expone credenciales. |

## 04. Verificación
| Comando / control | Resultado |
|---|---|
| `npm run verify` | Lint, tipos, **62/62 pruebas** y build en verde |
| `bash scripts/local-db.sh` | Migraciones `0000`–`0015`; invariantes base, S2, S4, S5 y S6 en verde |
| Prueba funcional local | Importación `1` fila; repetirla no duplica; PMS `101000` vs SAB `100000` → diferencia `1000`; snapshot → `bloqueado` |
| Migración en VPS | `0015` aplicada por SSH/`docker exec psql`; pgTAP S6 **9 ok / 0 not ok** |
| Despliegue | Imagen `orion-web:v5`; health `sprint: S6`; `/intranet/operaciones` → 303; APIs → 401 sin credenciales |
| Cron | `50 7 * * * … /api/intranet/sab/reconcile` instalado; llamada con `CRON_SECRET` → HTTP 200 |

## 05. Pendientes y riesgos
| Ítem | Situación | Acción |
|---|---|---|
| Credenciales SAB | No hay acceso SFTP/API al custodio; la importación es por CSV cargado por Operaciones | Solicitar convenio/credenciales y automatizar la descarga (INT-05, S9) |
| CRM | Pendiente desde S3 | `CRM_API_URL`/`CRM_API_TOKEN`; contrato en `docs/CRM_Integration_Spec.md` |
| RLS de `app.mandates`/`app.notifications` | Denegar por defecto | Activar en S7 y S9 |
| Heredados | Google Client Secret y re-enrolamiento TOTP | Acciones externas del propietario |
| CSV simple | Sin soporte de comas dentro de comillas | Ampliar el parser si el formato del custodio lo requiere |

## 06. Fuentes y anexos
| Fuente | Uso |
|---|---|
| Plan de Trabajo para Desarrollar la Aplicación | S6, UC-09 y P-05/P-06 |
| Plan de Integraciones (APIs) | INT-05 · SFTP/API de extractos SAB |
| `docs/ROUTES.md` | Mapa de rutas actualizado a S6 |
| `supabase/migrations/0015_s6_pms.sql` | Tablas, RPC, vistas y conciliación |
| `supabase/tests/s6.sql`, `tests/sql/s6_assert.sql` | pgTAP e invariantes SQL |
| `lib/domain/sab.ts` | Parser CSV y formato TWR con sus 5 pruebas |

---
*Fin del informe · Sprint 6 · Plataforma ORIÓN · 25 de noviembre de 2026*
