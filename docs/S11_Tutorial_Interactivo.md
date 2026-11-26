# Tutorial interactivo · Edición S11

**Estado:** generado el 26/11/2026 · voz **Mónica** (`es_ES`) · **25 capítulos · 4:56**.

## Archivos

| Archivo | Ubicación versionada | Copia de entrega |
|---|---|---|
| Video narrado | `docs/evidencia/Tutorial_ORION_Narrado_Monica_S11.mp4` | `../_Documentos_Sistema/Tutorial_ORION_Narrado_Monica_S11.mp4` |
| HTML interactivo | `docs/evidencia/Tutorial_ORION_S11_Interactivo.html` | `../_Documentos_Sistema/Tutorial_ORION_S11_Interactivo.html` |
| Póster | `docs/evidencia/Tutorial_ORION_S11_poster.png` | `../_Documentos_Sistema/Tutorial_ORION_S11_poster.png` |
| Tiempos de capítulos | `docs/evidencia/tutorial_s11_capitulos.json` | — |

La edición S10 se conserva sin modificaciones. Generadores:

- `scripts/tutorial/construir_video_monica_s11.py` — reutiliza las 17 diapositivas originales, actualiza las 4 de S10 y añade 4 de S11; emite el MP4 y el JSON de capítulos con tiempos reales (ffprobe).
- `scripts/tutorial/actualizar_html_s11.py` — deriva el HTML de la edición anterior y sustituye capítulos, duración, enlaces y hitos del recorrido.

## Cambios respecto a la edición S10

| Capítulo | Antes (S10) | Ahora (S11) |
|---|---|---|
| 18 · Seguridad | CSP y Permissions-Policy | **CSP con nonce por petición**, sin `unsafe-inline`/`unsafe-eval`; RLS 20/20 y MFA |
| 19 · Accesibilidad | 24 pruebas de contraste | **Lighthouse 100/100**, axe sin violaciones, teclado, reflow 256–640 px y `forced-colors` |
| 20 · Calidad | 169 pruebas | **174 aprobadas + 6 omitidas**; 12 features y 41 escenarios |
| 21 · Entrega | `orion-web:v13` | **`orion-web:v14`**, p95 973 ms, health `S10` |
| 22 · Operaciones S11 | — | Alertas cada 5 min, backup cifrado, restauración aislada y 22 migraciones registradas |
| 23 · Seguridad y despliegue S11 | — | Variables MFA explícitas, `auth` healthy, `v14` con `v13` para rollback |
| 24 · Pendientes | — | Credenciales CRM/SAB/ERP/SUNAT, VoiceOver/NVDA, gobernanza y confirmación TOTP |
| 25 · Cierre | «Siguiente: S11» | Estado actual y camino hacia el release 1.0 |

## Verificación del HTML

Cargado con Playwright + Chrome real: **25 capítulos renderizados**, `src` apuntando al MP4 S11 y **0 errores JavaScript**. El video se generó con `say -v Mónica` y `ffmpeg`; duración confirmada por `ffprobe`: 296,72 s.
