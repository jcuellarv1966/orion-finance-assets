# Informe de Ejecución del Sprint 5 — ORIÓN
**Versión:** 1.0 · **Fecha:** 25 de noviembre de 2026
**Sprint:** S5 · KYC y cumplimiento (semana 6)
**Casos de uso:** UC-03 (alta) y UC-04 (aprobación) · **Proceso:** P-02
**Entregable:** Flujo KYC completo · **Código fuente:** `_Aplicacion_ORION`

> Estado: backlog S5 implementado, migración `0014` aplicada en el VPS con
> pgTAP 8/8 e imagen `orion-web:v4` desplegada (`/api/health` → `sprint: S5`).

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
Alta de KYC con DJ patrimonio, verificación GAFI/OFAC y aprobación con `aal2`,
aprobador distinto del cargador y evidencia en el bucket privado.

| ID | Ítem | Detalle | Estado |
|---|---|---|---|
| S5-01 | Pantalla de cumplimiento | WF-15: `/intranet/cumplimiento` con rol interno y `aal2` | Completado |
| S5-02 | Alta de expediente | Formulario con cliente, DJ y evidencia; RPC `app.submit_kyc` | Completado |
| S5-03 | Evidencia DJ | `app.documents` (`kind='dj_patrimony'`) + bucket `orion-documents` | Completado |
| S5-04 | Checklist GAFI/OFAC | Marcas en `kyc_records` y validación antes de aprobar | Completado |
| S5-05 | Aprobación/rechazo | RPC `app.review_kyc`: `aal2`, aprobador distinto, motivo de rechazo | Completado |
| S5-06 | Panel y DoD | Enlace desde `/intranet`, 5 pruebas nuevas, SQL y build | Completado |

## 02. Pantallas y rutas
| Ruta | Función | Origen de datos |
|---|---|---|
| `/intranet/cumplimiento` | Panel de expedientes, alta y revisión | `app.vw_pending_kyc`, `app.clients` |
| `POST /api/intranet/kyc` | Alta de KYC y evidencia DJ | `app.submit_kyc` |
| `POST /api/intranet/kyc/[id]/revisar` | Aprobación o rechazo | `app.review_kyc` |

## 03. Base de datos y seguridad
| Objeto | Cambio |
|---|---|
| `app.submit_kyc` | `SECURITY DEFINER`: valida rol, cliente, patrimonio y fecha; crea el expediente y usa `app.register_document` para la evidencia. |
| `app.review_kyc` | `SECURITY DEFINER`: exige `aal2`, rol interno, aprobador distinto, listas GAFI/OFAC y DJ vigente (30 días); actualiza `app.clients.kyc_status`. |
| Constraints | `kyc_distinct_approver` y `kyc_approval_complete` de S2 permanecen activas y verificadas. |
| Auditoría | `kyc.submit`, `kyc.approve` y `kyc.reject` en `audit.audit_log` con `correlation_id`. |

## 04. Verificación
| Comando / control | Resultado |
|---|---|
| `npm run verify` | Lint, tipos, **57/57 pruebas** y build en verde |
| `bash scripts/local-db.sh` | Migraciones `0000`–`0014` e invariantes base, S2, S4 y S5 en verde |
| PRUEBA funcional local | Alta `true`; sin listas → `missing_lists`; sin MFA → `mfa_required`; aprobación → `approved` en `kyc_records` y `clients` |
| Migración en VPS | `0014` aplicada por SSH/`docker exec psql`; pgTAP S5 **8 ok / 0 not ok** |
| Despliegue | Imagen `orion-web:v4` publicada; health `sprint: S5`; `/` → 200; rutas privadas → 303; APIs → 401/405 sin sesión |

## 05. Pendientes y riesgos
| Ítem | Situación | Acción |
|---|---|---|
| CRM | Pendiente desde S3 | `CRM_API_URL`/`CRM_API_TOKEN`; contrato en `docs/CRM_Integration_Spec.md` |
| Conciliación SAB | Aproximación por órdenes aprobadas | Importación real en S6 |
| RLS de `app.mandates`/`app.notifications` | Denegar por defecto | Activar en S7 y S9 |
| Heredados | Google Client Secret y re-enrolamiento TOTP | Acciones externas del propietario |
| DJ vigente | Regla de 30 días aplicada en la RPC; la constraint SQL no la cubre | Mantener validación en RPC y en pruebas |

## 06. Fuentes y anexos
| Fuente | Uso |
|---|---|
| Plan de Trabajo para Desarrollar la Aplicación | S5, UC-03/04 y P-02 |
| `docs/ROUTES.md` | Mapa de rutas actualizado a S5 |
| `supabase/migrations/0014_s5_kyc.sql` | RPC de alta y revisión KYC |
| `supabase/tests/s5.sql`, `tests/sql/s5_assert.sql` | pgTAP e invariantes SQL |
| `lib/domain/kyc.ts` | Reglas puras y sus 5 pruebas |

---
*Fin del informe · Sprint 5 · Plataforma ORIÓN · 25 de noviembre de 2026*
