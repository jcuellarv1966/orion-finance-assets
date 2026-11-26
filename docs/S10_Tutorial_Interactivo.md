# ORIÓN · Tutorial interactivo del Sprint 10

**Archivo:** `_Documentos_Sistema/Tutorial_ORION_S10_Interactivo.html`
**Video asociado:** `_Documentos_Sistema/Tutorial_ORION_Narrado_Monica_S10.mp4`
**Fecha:** 26 de noviembre de 2026

El archivo HTML es **autónomo**: no requiere servidor ni dependencias externas. Se abre directamente en un navegador y reproduce el video narrado de 22 capítulos con elementos interactivos y animaciones.

## Elementos interactivos

| Elemento | Funcionalidad |
|---|---|
| Capítulos | 22 botones con marca de tiempo; al pulsarlos se desplaza el video y se reproduce desde ese punto. El capítulo activo se resalta automáticamente durante la reproducción. |
| Botón «Ver bloque S10» | Salta al minuto 2:52, donde empiezan las cuatro diapositivas de calidad y seguridad. |
| Barra de progreso y reloj | Se actualizan con el evento `timeupdate` del video. |
| Recorrido animado | Seis nodos (Seguridad → RLS → Gherkin → Accesibilidad → Carga → Entrega v13) que se iluminan según el capítulo en curso. |
| Métricas animadas | Contadores con interpolación al entrar en pantalla: 169 pruebas, 111 pgTAP, 24 pruebas WCAG, 20/20 tablas con RLS, 973 ms p95 y 12 features. |
| Transcripción | Lista desplegable con los 22 capítulos, su tiempo y una descripción. |
| Cuestionario | 4 preguntas con respuesta inmediata y puntaje final. |
| Pantalla completa | Botón que usa la API Fullscreen sobre el reproductor. |

## Animaciones

- Barrido de luz sobre el video y latido del indicador «SPRINT 10 · v13».
- Entrada escalonada de las tarjetas de métricas (`@keyframes entrar`).
- Conectores animados entre las fases del recorrido.
- Transiciones suaves al cambiar de capítulo activo.
- Todas las animaciones se desactivan con `prefers-reduced-motion: reduce`.

## Accesibilidad

`lang="es"`, enlace de salto al contenido, `:focus-visible` con contraste cobalto, botones nativos con `aria-label`, `aria-current` en el capítulo activo y `aria-live="polite"` en la respuesta del cuestionario. Los colores cumplen WCAG 2.2 (mínimo 4,5:1 en texto normal).

## Verificación

Probado con Playwright: 22 capítulos y 22 entradas de transcripción, salto al capítulo 19 → `currentTime = 188 s`, contador de métricas a 169, respuesta correcta del cuestionario y **0 errores de JavaScript**.
