# S11 · Plan (planificado, no ejecutado)

Sprint 11 no tiene código, commit ni despliegue. Este documento registra
formalmente el trabajo diferido de S10 para que las referencias a «S11» dejen
de ser una mención sin artefacto.

| ID | Ítem diferido | Origen | Criterio de aceptación |
|---|---|---|---|
| S11-01 | Logging y alertas centralizados | `docs/S10_Seguridad_OWASP.md` (Logging & Monitoring, «Parcial») | Eventos `erp.enqueue` / `sunat.enqueue` con `correlation_id` enviados a un colector; alerta ante reintentos agotados y errores RLS |
| S11-02 | Backups cifrados y prueba de restauración | `docs/S10_Seguridad_OWASP.md` (Software & Data Integrity, «Parcial») | Backup cifrado programado de Postgres + Storage; restauración verificada en entorno aislado con bitácora |
| S11-03 | Validación manual de accesibilidad | `docs/S10_Accesibilidad.md` (checklist pendiente) | axe/Lighthouse por ruta, recorrido solo teclado, foco no obscurecido, zoom 200/400 % visual y lectores de pantalla (VoiceOver/NVDA) |
| S11-04 | Cierre de credenciales externas | 6 escenarios `it.skip` en `tests/s10/gherkin/gherkin.test.ts` | Google OAuth + TOTP reales, CRM + SMTP reales, SFTP/API SAB, ERP + SUNAT reales; las 6 pruebas pasan sin omitirse |
| S11-05 | Tabla de control de migraciones en el VPS | `docs/S10_Seguridad_OWASP.md` | Registro aplicado/fecha/hash de `0000`–`0021` consultable desde la BD |

## Estado

- **No ejecutado.** No existe rama `s11`, tag `s11` ni commit de S11.
- Los ítems S11-01, S11-02 y S11-05 son deuda de trazabilidad/operación; no bloquean el MVP S0–S10.
- El alcance funcional S10 quedó cerrado con `npm run verify` en verde y `npm audit` en 0.

Al iniciar S11, este documento debe convertirse en el informe de ejecución correspondiente.
