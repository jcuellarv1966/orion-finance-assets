# Informe de Ejecución del Sprint 10 — ORIÓN

**Versión:** 1.0 · **Fecha:** 26 de noviembre de 2026
**Sprint:** S10 · Calidad y seguridad (semana 11)
**Objetivo:** OWASP 2025, revisión de RLS, Gherkin de todos los UC, accesibilidad WCAG 2.2 y pruebas de carga
**Entregable:** Informe de calidad · **Código fuente:** `_Aplicacion_ORION`
> Estado: **ejecutado** con 8/9 ítems completados y 1 parcial por credenciales externas. Imagen `orion-web:v13` desplegada. `/api/health` permanece en `S8` porque S9 sigue sin cerrar.

## 01. Backlog ejecutado

| ID | Ítem | Detalle | Estado |
|---|---|---|---|
| S10-01 | Revisión OWASP Top 10 2025 | 9 riesgos revisados en producción y repositorio; cabeceras reforzadas con CSP y Permissions-Policy; `npm audit --omit=dev` en 0 | Completado |
| S10-02 | Revisión de RLS y grants | 20/20 tablas con RLS, 13 funciones `SECURITY DEFINER` con `search_path` fijo, grants revisados; 111/111 pgTAP | Completado |
| S10-03 | Gherkin de los 12 UC | 12 features, 41 casos: 35 ejecutados y 6 omitidos con motivo explícito por credenciales externas | Completado |
| S10-04 | Accesibilidad WCAG 2.2 | 24 pruebas de contraste/estructura; correcciones en 20 archivos de `app/` | Completado (validación manual pendiente) |
| S10-05 | E2E KYC, pagaré y reporte | 10 pruebas de flujo con réplica en memoria de las políticas RLS; sin acceso cruzado | Completado |
| S10-06 | Pruebas de carga | 83 clientes / 26 concurrentes; p95 973 ms, 0 errores (límite 3000 ms) | Completado |
| S10-07 | Pruebas de integración (idempotencia / `correlation_id`) | Gobernanza P-11, cola, OpenAPI y pgTAP verificados; criterios con APIs reales requieren credenciales | **Parcial** (depende de S9) |
| S10-08 | Cobertura de reglas de negocio | `lib/domain`: 100% en sentencias/líneas, 90,61% en ramas; 5 pruebas nuevas de casos límite | Completado |
| S10-09 | Informe de calidad y despliegue | Documentos de calidad, Gherkin, accesibilidad y RLS; imagen `v13` publicada; tutorial narrado actualizado con S10 | Completado |

## 02. Evidencia por tarea

### 2.1 OWASP y configuración

`docs/S10_Seguridad_OWASP.md` contiene la tabla de los 9 riesgos con su control y estado. Resultados destacados:

- Production: TLS de Let's Encrypt válido hasta 22/02/2027, HSTS, `nosniff`, `DENY` y `Referrer-Policy`.
- Cabeceras nuevas verificadas en `v13`: `Content-Security-Policy` y `Permissions-Policy`.
- `npm audit --omit=dev`: 0 vulnerabilidades. Auditoría completa: 3 hallazgos **solo de desarrollo** (`vitest`, `@vitest/mocker`, `tinypool`), sin impacto en la imagen publicada.
- Escaneo de secretos en `app/`, `lib/`, `scripts/` y `config/`: sin coincidencias.
- `x-powered-by: Next.js` persiste porque lo añade Traefik; registrado como observación.

### 2.2 RLS y grants

`docs/S10_RLS_Review.md` y `scripts/s10_security_review.sql`. Las 20 tablas de `content`, `app` y `audit` tienen RLS activo; las 3 con 0 políticas son internas y no tienen grants para `anon`/`authenticated` (denegar por defecto). Las 13 funciones `SECURITY DEFINER` fijan `search_path=""`. No se requirieron cambios en base de datos.

### 2.3 Gherkin y E2E

`docs/S10_Gherkin_E2E.md`. 12 archivos `.feature` en español con tags `@UC-xx` y de criticidad; runner propio en `parser.ts`/`steps.ts` sin dependencias nuevas, integrado con Vitest.

- Gherkin: 41 casos, **35 ejecutados / 6 omitidos** (Google OAuth real, CRM+SMTP, challenge TOTP real, SAB, ERP+SUNAT). Los pasos externos lanzan error si se ejecutan: no se simula éxito.
- E2E: 10 pruebas en `kyc.e2e.test.ts`, `pagare.e2e.test.ts` y `reporte.e2e.test.ts`, con `tests/s10/helpers/rls.ts` replicando el aislamiento por `client_id` y los roles internos.
- Comando: `npm run test:s10` → 6 archivos, 75 pasadas, 6 omitidas.

### 2.4 Accesibilidad

`docs/S10_Accesibilidad.md`. Correcciones: `lang="es"`, skip link y `#contenido-principal`, contraste de `--color-ink-muted` (4,02 → 5,15:1 sobre superficie), nuevo `--color-field-border` (3,06:1), foco visible restaurado en 4 inputs, `<caption>`/`scope="col"` en 12 tablas (65 encabezados), jerarquía `h1→h2` y `role="alert"`. 24/24 pruebas en verde. Queda validación manual con navegador (axe/Lighthouse, teclado, zoom, lectores de pantalla).

### 2.5 Carga

`scripts/s10_load_test.mjs` contra servidor local (`npm start`, no contra producción): 83 peticiones, 26 concurrentes, 0 errores, p50 235 ms, **p95 973 ms**, máximo 1056 ms. Límite del plan: 3000 ms. Nota: los reportes autenticados requieren sesión real; se midió la guarda `/extranet/estados` junto con las rutas públicas y `/api/health`.

### 2.6 Cobertura

`npx vitest run --coverage` con `@vitest/coverage-v8`: `lib/domain` 100% de sentencias y líneas, 100% de funciones, 90,61% de ramas. Se añadieron `tests/s10_reglas.test.ts` (5 pruebas) para cubrir validaciones límite de ERP, SUNAT, KYC, soporte, CSV SAB y etiquetas.

## 03. Verificación consolidada

| Control | Resultado |
|---|---|
| `npm run lint` | 0 errores, 0 advertencias |
| `npm run typecheck` | Sin errores |
| `npm test` | 28 archivos, **169 pasadas + 6 omitidas** (175) |
| `npm run test:s10` | 6 archivos, 75 pasadas + 6 omitidas (81) |
| `npm run build` | Correcto; Proxy activo y 45 entradas en el manifiesto |
| pgTAP en el VPS | 10 suites, 111/111; 8 invariantes SQL sin errores |
| Imagen desplegada | `orion-web:v13`, contenedor recreado con el mismo `env-file` y red `dokploy-network`; 3 crons activos |
| HTTP en producción | `/api/health` 200 (`S8`/`production`), `/` 200, `/intranet` 303; CSP y Permissions-Policy presentes |

## 04. Cambios en el repositorio

- `next.config.ts`: CSP y Permissions-Policy.
- `app/`: 20 archivos con correcciones de accesibilidad (layouts, formularios, tablas y estados).
- `tests/s10/`: 12 features, parser/runner Gherkin, 10 pruebas E2E y 24 pruebas de accesibilidad.
- `tests/s10_reglas.test.ts`: 5 pruebas de cobertura de reglas.
- `scripts/s10_security_review.sql` y `scripts/s10_load_test.mjs`.
- `scripts/tutorial/construir_video_monica_s10.py` y `_Documentos_Sistema/Tutorial_ORION_Narrado_Monica_S10.mp4`: tutorial narrado con 4 diapositivas nuevas de S10 (22 en total, 4:05 min, 1920×1080, voz Mónica). Las 18 capturas se recapturaron desde el código `v13` (logueo con sesión JWT temporal, sin credenciales persistidas) y `capturar.mjs` se ajustó para capturar `/login` sin sesión y reinyectar la cookie en cada ruta privada. El video original se conserva como respaldo. Además se publicó `_Documentos_Sistema/Tutorial_ORION_S10_Interactivo.html`: visor autónomo con 22 capítulos navegables, recorrido animado del Sprint 10, contadores, transcripción y cuestionario (detalle en `docs/S10_Tutorial_Interactivo.md`).
- `docs/S10_Seguridad_OWASP.md`, `docs/S10_RLS_Review.md`, `docs/S10_Gherkin_E2E.md`, `docs/S10_Accesibilidad.md`.
- `package.json`: script `test:s10` (sin dependencias nuevas).

No se modificó ningún dato de producción; las suites pgTAP se ejecutaron con `rollback`. La contraseña `root` del VPS no se escribió en ningún archivo y los artefactos temporales se eliminaron.

## 05. Pendientes y riesgos

| Ítem | Situación | Acción |
|---|---|---|
| 6 escenarios Gherkin omitidos | Requieren Google OAuth real, TOTP real, CRM/SMTP, SAB, ERP y SUNAT | Inyectar credenciales de S9 y ejecutar `npm run test:s10` de nuevo |
| Criterios de aceptación de integración (S10-07) | Implementación y queue verificadas; falta disparar eventos reales | Ejecutar los 5 criterios de `docs/S9_Integration_Spec.md` tras las credenciales |
| Validación manual de accesibilidad | Automatización al 100% en verde | axe/Lighthouse por ruta, teclado, zoom 200/400%, lectores de pantalla y `forced-colors` |
| Ramas de `lib/domain` | 90,61% cubiertas | Ampliar casos límite si QA lo requiere |
| Dependencias de desarrollo | 3 hallazgos (`vitest`, `@vitest/mocker`, `tinypool`) | Planear subida a Vitest 4.1.11+ en un ciclo dedicado (cambio mayor) |
| Gobernanza de seguridad | Inventario de datos, aviso ARCO, procedimiento de incidentes y política de contraseñas pendientes | Oficial de Cumplimiento |
| Variables MFA explícitas | No aparecen en el contenedor `auth`; hay 1 factor TOTP verificado y guardas `aal2` activas | Fijar `GOTRUE_MFA_TOTP_*` en el stack en una ventana de mantenimiento |
| S11 | Hardening, respaldos, DR, monitoreo y release 1.0 | Siguiente sprint |

## 06. Conclusión

El Sprint 10 queda **ejecutado** con el entregable de informe de calidad disponible y la imagen `v13` en producción. No hay hallazgos críticos de seguridad: RLS, autenticación, dependencias de producción y cabeceras están conformes. La única tarea parcial (S10-07) y los 6 escenarios omitidos están ligados a credenciales externas de S9, no a defectos del código. Para completar la certificación total, ejecutar los criterios de integración y la validación manual de accesibilidad.

## 07. Fuentes

| Fuente | Uso |
|---|---|
| `_Documentos_Sistema/Plan_de_Trabajo_para_Desarrollar_la_Aplicacion.md` | Objetivo, backlog y criterios de S10 |
| `_Documentos_Sistema/Protocolos_de_Seguridad_y_Proteccion_de_Datos.pdf` | OWASP 2025, checklist y WCAG 2.2 |
| `_Documentos_Sistema/Casos_de_Uso_y_Criterios_de_Aceptacion.pdf` | Escenarios Gherkin UC-01…UC-12 |
| `_Documentos_Sistema/Informe_de_Auditoria_S0_S9.md` | Estado previo y pendientes de S9 |
| `_Aplicacion_ORION/docs/S10_*.md` | Evidencia detallada por tarea |
| `_Aplicacion_ORION/scripts/s10_*.{sql,mjs}` | Consulta de seguridad y prueba de carga |
| Verificación reproducida y despliegue en el VPS, 26/11/2026 | Evidencia final |

---
*Fin del informe · Sprint 10 · Plataforma ORIÓN · 26 de noviembre de 2026*
