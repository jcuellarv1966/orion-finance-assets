# S11 · Plan de ejecución

**Estado:** planificado · **Supuesto de duración:** 2 semanas (10 días hábiles).
Los días y la capacidad se ajustan al calendario real del equipo.

## 1. Objetivo

Cerrar la deuda operativa, de seguridad y de validación que quedó diferida al finalizar S10, y dejar la plataforma en condición de **release 1.0**. No se incorporan funcionalidades de negocio nuevas.

## 2. Prerrequisitos

| Prerrequisito | Responsable | Necesario para |
|---|---|---|
| Credenciales `CRM_*`, `SAB_*`, `ERP_*`, `SUNAT_*` y `CRM_WEBHOOK_SECRET` (`docs/S9_Despliegue_VPS.md` §3) | Área de CRM / SAB / ERP / SUNAT | S11-04 y cierre de S10-07 |
| Ventana de mantenimiento del VPS (reinicio de contenedores `app`, `auth`, `db`) | Infra | S11-02, S11-07 |
| Copia aislada de Postgres + Storage para la prueba de restauración | Infra | S11-02 |
| Navegador con `axe`/Lighthouse (`npx` sin fijar devDependencies) y VoiceOver en macOS | QA | S11-03 |
| Acceso al colector de logs/alertas que se defina | Backend | S11-01 |

## 3. Backlog estimado

| ID | Tarea | Puntos | Horas | Dependencias | Responsable |
|---|---|---:|---:|---|---|
| S11-05 | Tabla de control de migraciones (`0000`–`0021`) | 2 | 4–6 | Ninguna | Backend |
| S11-06 | Gobernanza: inventario, aviso ARCO, incidentes, contraseñas | 3 | 6–10 | Ninguna | Oficial de Cumplimiento |
| S11-07 | `GOTRUE_MFA_TOTP_*` explícitos y re-enrol TOTP | 2 | 4–6 | Ventana `auth` | Infra + Backend |
| S11-01 | Logging y alertas centralizados | 5 | 12–16 | Eventos outbox existentes | Backend |
| S11-02 | Backups cifrados y prueba de restauración | 5 | 10–14 | Copia aislada + ventana VPS | Infra |
| S11-03 | Validación manual de accesibilidad | 3 | 8–12 | App desplegada; parcial antes de credenciales | QA |
| S11-04 | Credenciales externas y 6 escenarios Gherkin | 8 | 16–24 | Credenciales S9 | Backend + QA |
| S11-08 | Cobertura de ramas `lib/domain` ≥ 95 % (opcional) | 2 | 4–8 | Ninguna | QA |

**Total:** 28 puntos · 64–90 h (26 puntos / 60–82 h sin el opcional S11-08).

## 4. Orden de dependencias

```mermaid
flowchart LR
  A[S11-05 control migraciones] --> E[S11-01 logging y alertas]
  C[S11-06 gobernanza] --> Z[Release 1.0]
  D[S11-07 MFA / TOTP] --> Z
  F[S11-02 backups + restore] --> Z
  B[Credenciales S9] --> G[S11-04 credenciales y 6 pruebas]
  G --> H[S11-03 cierre validación accesibilidad]
  G --> Z
  E --> Z
  H --> Z
  I[S11-08 cobertura opcional] --> Z
```

La ruta crítica es **credenciales S9 → S11-04 → cierre de S11-03 → release**. Si las credenciales no llegan antes del día 6, S11 se cierra parcialmente y S11-04 se reprograma.

## 5. Secuencia por días

| Día | Trabajo | Entregable del día |
|---|---|---|
| 1 | Kickoff; confirmar credenciales y ventana VPS; iniciar S11-05, S11-06 y S11-07 | Checklist de prerrequisitos; dueños asignados |
| 2 | Cerrar S11-05 y S11-07; iniciar S11-01 | Tabla de migraciones; variables MFA fijadas; TOTP enrolado |
| 3 | Escalar si faltan credenciales; avanzar S11-01 y preparar S11-02 | Reglas de alerta; script de backup propuesto |
| 4 | S11-02: backup cifrado y restauración en entorno aislado | Bitácora de restauración |
| 5 | S11-01: envío de eventos y alertas ante reintentos agotados | Panel/colector con eventos de prueba |
| 6 | S11-03: axe/Lighthouse y recorrido de teclado en rutas públicas y auth | Hallazgos de accesibilidad corregidos |
| 7 | S11-04: inyectar credenciales, recrear contenedor, ejecutar los 5 criterios de `S9_Integration_Spec.md` | Criterios de integración en verde |
| 8 | S11-04: des-omitar los 6 `it.skip`, ejecutar `npm run test:s10` | 81/81 pruebas S10 sin omitidas |
| 9 | S11-03: cierre con rutas autenticadas, zoom 200/400 %, lector de pantalla, `forced-colors` | Checklist WCAG 2.2 completo |
| 10 | S11-08 (si QA lo pide); `npm run verify`; release 1.0; informe de ejecución | `docs/S11_Ejecucion.md` + tag `s11`/`v1.0` |

## 6. Definición de terminado

| ID | Done cuando… |
|---|---|
| S11-01 | Los eventos `erp.enqueue`/`sunat.enqueue` llegan al colector con `correlation_id` y salta una alerta ante reintentos agotados o error RLS |
| S11-02 | Existe backup cifrado programado y se restauró con éxito en entorno aislado, con bitácora firmada por Infra |
| S11-03 | Los 4 ítems manuales del checklist están marcados con evidencia (capturas o notas) en `docs/S11_Ejecucion.md` |
| S11-04 | Los 6 escenarios pasan sin `it.skip` y los 5 criterios de integración real están ejecutados; `npm run test:s10` = 81/81 |
| S11-05 | La tabla de control devuelve `0000`–`0021` con fecha y hash en el VPS |
| S11-06 | Los cuatro documentos de gobernanza están aprobados por Cumplimiento |
| S11-07 | Las variables aparecen en el stack y el nuevo factor TOTP accesó correctamente con guardia `aal2` |
| S11-08 | Cobertura de ramas ≥ 95 % y `npm test` sigue en verde |

## 7. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Las credenciales externas no llegan | Alto — bloquea S11-04 y el release | Escalar el día 3; mantener los 6 `it.skip` con motivo y cerrar S11 como parcial |
| La prueba de restauración afecta producción | Alto | Restaurar solo en copia aislada; nunca sobre el volumen en uso |
| Re-enrol TOTP invalida sesiones activas | Medio | Hacerlo en la ventana de mantenimiento y avisar a los usuarios |
| `axe`/Lighthouse requieren dependencias nuevas | Medio | Usar `npx` temporal; no fijar devDependencies |
| VoiceOver/NVDA no disponible | Medio | VoiceOver en macOS para el pase principal; NVDA queda registrado como pendiente si no hay Windows |
| CSP con nonce falla en producción | Medio | Repetir verificación de cabecera y scripts tras cada despliegue (`proxy.ts`) |

## 8. Entregables y evidencia

- `docs/S11_Ejecucion.md` — informe final del sprint (convierte este plan en resultado).
- `docs/evidencia/` — capturas de axe/Lighthouse, bitácora de restauración, salida de `npm run test:s10`, criterios de integración.
- Scripts nuevos previstos: `scripts/s11_backup.sh`, `scripts/s11_restore.sh`, `scripts/s11_migration_registry.sql`.
- Cambios en config: `docker-compose.yml` (logging/MFA), tabla de migraciones, pruebas sin `it.skip`.
- Tags: `s11` al cierre y `v1.0` si se aprueba el release.

## 9. Cierre

S11 se considera cerrado cuando `npm run verify` esté en verde, `npm audit` en 0, no queden `it.skip` por credenciales y el informe `docs/S11_Ejecucion.md` esté aprobado. Cualquier ítem no completado se documenta explícitamente como deuda para S12.
