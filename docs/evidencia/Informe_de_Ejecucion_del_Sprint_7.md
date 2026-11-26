# Informe de Ejecución del Sprint 7 — ORIÓN
**Versión:** 1.0 · **Fecha:** 25 de noviembre de 2026
**Sprint:** S7 · Extranet cliente (semana 8)
**Casos de uso:** UC-05 (consultar cartera) y UC-06 (descargar estado de cuenta)
**Procesos:** P-03, P-07 · **Entregable:** Autoservicio del cliente

> Estado: backlog S7 implementado, migración `0016` aplicada con pgTAP 8/8 e
> imagen `orion-web:v6` desplegada (`/api/health` → `sprint: S7`).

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
Autoservicio del cliente con RLS por `client_id`, cartera propia y estados de
cuenta Mensuales aprobados en PDF con marca de agua.

| ID | Ítem | Detalle | Estado |
|---|---|---|---|
| S7-01 | RLS de `app.mandates` | Política `mandates_read_scoped` (cliente por `client_id`, roles internos) | Completado |
| S7-02 | Inicio `/extranet` | Resumen del titular y accesos; sustituye al placeholder de S1 | Completado |
| S7-03 | Cartera `/extranet/cartera` | UC-05: AUM, TWR, distribución y detalle, solo filas propias | Completado |
| S7-04 | Estados `/extranet/estados` | UC-06: solo cierres aprobados, descarga PDF registrada | Completado |
| S7-05 | Documentos `/extranet/documentos` | Listado por titular con enlace firmado de 10 minutos | Completado |
| S7-06 | DoD | 5 pruebas nuevas, pgTAP/RLS y build en verde | Completado |

## 02. Pantallas y rutas
| Ruta | Función | Origen de datos |
|---|---|---|
| `/extranet` | Inicio del cliente | `clients`, `vw_client_summary`, `account_statements`, `documents` |
| `/extranet/cartera` | Cartera y distribución | `vw_client_summary`, `vw_client_twr`, `positions` |
| `/extranet/estados` | Estados aprobados | `app.account_statements` |
| `/extranet/documentos` | Documentos del titular | `app.documents` + Storage |
| `/api/reportes/[id]` | Descarga PDF con marca de agua | Generador local + `audit_log` |
| `/api/intranet/reportes/[id]/aprobar` | Aprobación de cierres | `app.approve_statement` |
| `/api/clientes/documentos/[id]` | Enlace firmado temporal | `urlFirmadaDocumento` |

## 03. Base de datos y seguridad
| Objeto | Cambio |
|---|---|
| `app.mandates` | Política de lectura/gestión por `client_id` o roles internos; antes denegar por defecto desde S2. |
| `app.account_statements` | Tabla de cierres mensuales con RLS: roles internos gestionan; el cliente solo lee `approved` de su `client_id`. |
| `app.approve_statement` | RPC `SECURITY DEFINER` con rol interno y `aal2`. |
| PDF | Generador mínimo sin dependencias, con marca de agua del titular y periodo; cada descarga se audita (`report.download`). |

## 04. Verificación
| Comando / control | Resultado |
|---|---|
| `npm run verify` | Lint, tipos, **67/67 pruebas** y build en verde |
| `bash scripts/local-db.sh` | Migraciones `0000`–`0016`; invariantes base, S2, S4, S5, S6 y S7 en verde |
| Prueba funcional local | Cierre aprobado → `status: approved` con `approved_at`; sin `aal2` → `mfa_required` |
| Migración en VPS | `0016` aplicada; pgTAP S7 **8 ok / 0 not ok** |
| Despliegue | Imagen `orion-web:v6`; health `sprint: S7`; extranet → 303 sin sesión; APIs → 401 |

## 05. Pendientes y riesgos
| Ítem | Situación | Acción |
|---|---|---|
| CRM | Pendiente desde S3 | `CRM_API_URL`/`CRM_API_TOKEN`; contrato en `docs/CRM_Integration_Spec.md` |
| Firma de mandatos y pagarés | Pantallas WF-22/23 previstas en S8 | No incluidas en S7 |
| RLS de `app.notifications` | Resuelta en v0.1: políticas `notifications_client_read` y `notifications_staff_manage` aplicadas con migración `0017` | Sin acción |
| Heredados | Google Client Secret y re-enrolamiento TOTP | Acciones externas del propietario |
| Estados de cuenta | Dependen de que Operaciones apruebe cada cierre mensual | Flujo disponible en `/intranet/operaciones` |

## 06. Fuentes y anexos
| Fuente | Uso |
|---|---|
| Plan de Trabajo para Desarrollar la Aplicación | S7, UC-05/06 y P-03/P-07 |
| Casos de Uso y Criterios de Aceptación | Gherkin de UC-05 y UC-06 |
| `docs/ROUTES.md` | Mapa de rutas actualizado a S7 |
| `supabase/migrations/0016_s7_extranet.sql` | RLS de mandatos y estados de cuenta |
| `supabase/tests/s7.sql`, `tests/sql/s7_assert.sql` | pgTAP e invariantes SQL |
| `lib/reports/pdf.ts`, `lib/domain/extranet.ts` | PDF con marca de agua y reglas de cartera |

---
*Fin del informe · Sprint 7 · Plataforma ORIÓN · 25 de noviembre de 2026*
