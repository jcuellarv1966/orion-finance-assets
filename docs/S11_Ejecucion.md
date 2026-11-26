# S11 · Ejecución (informe parcial)

**Fecha:** 26/11/2026 · **VPS:** `srv1278626` (`62.72.8.25`) · **Alcance autorizado:** todo lo posible, S11-04 diferido, sin rotación de contraseña.

## Resultado consolidado

| ID | Tarea | Estado |
|---|---|---|
| S11-01 | Logging y alertas centralizados | **Completado** |
| S11-02 | Backups cifrados y prueba de restauración | **Completado** |
| S11-03 | Validación de accesibilidad | **Casi completado** (Lighthouse 100/100 + axe/teclado/reflow/forced-colors + árbol ARIA; falta solo la escucha con VoiceOver/NVDA) |
| S11-04 | Credenciales externas y 6 escenarios Gherkin | **Diferido** (CRM_API_URL/TOKEN vacíos; SAB/ERP/SUNAT ausentes; OAuth sí, 1 TOTP verified) |
| S11-05 | Tabla de control de migraciones | **Completado** |
| S11-06 | Gobernanza de seguridad | **Borradores** en `docs/gobernanza/`, pendientes de aprobación |
| S11-07 | Variables MFA y re-enrol TOTP | **Parcial** (variables fijadas; existe 1 factor TOTP verificado; falta confirmación del usuario) |
| S11-08 | Cobertura de ramas `lib/domain` | No solicitada por QA |

Evidencia machine-readable: `docs/evidencia/s11_resultados.json`.

## 1. S11-05 · Control de migraciones

Se creó `audit.migration_registry` (`filename`, `applied_at`, `sha256`, `applied_by`) y se registraron las **22 migraciones** `0000`–`0021` con hash SHA-256 calculado desde el repositorio. Script: `scripts/s11_migration_registry.sql`. Consulta de verificación: `select count(*) from audit.migration_registry` → **22**.

## 2. S11-02 · Backup cifrado y restauración

- Script `scripts/s11_backup.sh`: `pg_dump -Fc` + `openssl aes-256-cbc -pbkdf2`, clave en `/root/.orion_backup_pass` (600), retención 7 días.
- Primer backup: `/var/backups/orion/orion-20261126T153357Z.sql.enc`.
- Script `scripts/s11_restore_test.sh`: restaura en BD aislada `orion_restore_test_*`, verifica recuentos y elimina la BD.
- Recuentos idénticos a producción: `app.clients=0`, `app.notification_outbox=0`, `audit.audit_log=31`.
- `pg_restore` avisa sobre dos objetos de extensiones (`vault.secrets`, `log_min_messages`); no afectan los datos de la app.

## 3. S11-01 · Alertas

- Script `scripts/s11_alerts.sh` escribe NDJSON en `/var/log/orion/alerts.log` y, si existe `/root/.orion_alert_webhook`, publica el evento.
- Cron activo: `*/5 * * * * /usr/local/bin/s11_alerts.sh`.
- Muestra: `{"outbox_failed":0,"outbox_pending":0,"audit_5m":0}`.

## 4. S11-03 · Accesibilidad

Lighthouse 12 (solo categoría *accessibility*, 27/11/2026) sobre producción:

| Ruta | Score | Fallos |
|---|---:|---:|
| `/` | 100 | 0 |
| `/login` | 100 | 0 |
| `/institucional` | 100 | 0 |

Detalle: `docs/evidencia/lighthouse_accesibilidad_s11.json`.

Se añadió `scripts/s11_accesibilidad_manual.mjs` (Playwright con Chrome real + axe-core). Resultado en `docs/evidencia/s11_accesibilidad_manual.json`, en las 3 rutas:

- axe WCAG 2.0/2.1/2.2: **0 violaciones**.
- Recorrido con `Tab`: 11–12 elementos, **0 sin contorno**, **0 obscurecidos**, skip link activo en el primer Tab.
- Reflow sin desplazamiento horizontal a 640, 320 y 256 px (aproximación de zoom 200/400 %).
- `forced-colors: active`: **0 violaciones** y 0 errores JS.

Sigue pendiente únicamente la escucha real con lector de pantalla (VoiceOver/NVDA) de `caption`, `aria-live` y etiquetas de carga de archivos.

## 5. S11-07 · MFA

Se añadieron al compose del stack Supabase y se recreó solo el contenedor `auth`:

```
GOTRUE_MFA_TOTP_ENROLL_ENABLED: true
GOTRUE_MFA_TOTP_VERIFY_ENABLED: true
```

Contenedor `orionfinanceassets-supabase-zvjo8o-auth-1` en estado `healthy`. Falta eliminar la cuenta antigua de la app autenticadora y enrolar el nuevo factor con el usuario real.

## 6. Despliegue de los arreglos S10

Se construyó `orion-web:v14` desde el estado actual del repositorio y se recreó el contenedor `orion-web` con el mismo `env-file`, red `dokploy-network` y labels de Traefik. `orion-web:v13` se conserva para rollback.

- `/api/health` → `"sprint":"S10"`, `environment: production`.
- `/` → HTTP 200.
- CSP → `script-src 'self' 'nonce-…' 'strict-dynamic'`, sin `unsafe-inline` ni `unsafe-eval`.

## 7. Diferidos y recomendaciones

- **S11-04:** al recibir las credenciales, inyectarlas, recrear `orion-web` y ejecutar los 5 criterios de `docs/S9_Integration_Spec.md` y `npm run test:s10` esperando 81/81.
- **S11-03:** completar la validación manual con navegador y lector de pantalla.
- **S11-06:** presentar los borradores de `docs/gobernanza/` al Oficial de Cumplimiento.
- **S11-07:** re-enrol TOTP en ventana de mantenimiento; las sesiones activas se invalidarán.
- **Seguridad:** la contraseña `root` fue compartida en texto plano; no se rotó por decisión del propietario. **Rotar y migrar a clave SSH** es la recomendación pendiente.

## 8. Cierre

S11 queda **parcialmente ejecutado**. La ruta operativa (alertas, backups, control de migraciones, MFA configurable y despliegue de S10) está completa y verificada. Los bloqueos son externos (credenciales) o requieren intervención humana (re-enrol, lector de pantalla, aprobación de gobernanza).

## 9. Preparación dejada para los ítems bloqueados

- `scripts/s11_integrations_check.sh` valida las 10 variables requeridas y, al ejecutarlo en el VPS, devolvió `BLOQUEADO` con la lista exacta de credenciales faltantes (`docs/evidencia/s11_integraciones_check.json`).
- `docs/S11_TOTP_Reenrol.md` documenta el procedimiento de borrado/enrol/verificación del factor TOTP para la ventana de mantenimiento.
- `docs/gobernanza/Registro_Aprobaciones.md` deja trazabilidad de las 4 aprobaciones pendientes del Oficial de Cumplimiento.
- `scripts/s11_aria_snapshot.mjs` y su salida (`docs/evidencia/s11_aria_snapshot.json`) cubren estructuralmente lo que un lector de pantalla anunciaría (nombres de campos, headings y alertas) en rutas públicas.
