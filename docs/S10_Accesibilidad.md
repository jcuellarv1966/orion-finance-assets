# S10 · Accesibilidad WCAG 2.2 (ORIÓN)

Alcance: auditoría y corrección quirúrgica de `app/` (layouts, páginas, formularios, botones y tablas), tokens de `app/globals.css`, pruebas en `tests/s10/accesibilidad/contraste.test.ts` y verificación estática. Referencias: W3C WCAG 2.2 SC 1.4.3 (contraste mínimo), 1.4.11 (contraste no textual), 2.4.7 (foco visible), 2.4.1 (evitar bloqueos) y 4.1.3 (mensajes de estado); `Protocolos_de_Seguridad_y_Proteccion_de_Datos.pdf`.

No se instalaron dependencias. `axe-core` está en el árbol de dependencias, pero no hay DOM (`jsdom`/`happy-dom`) ni `@axe-core/playwright`, por lo que las pruebas automatizadas son de cálculo de contraste sobre los tokens reales del CSS y de análisis estático de los TSX. La ejecución de axe con navegador queda como validación manual (ver checklist).

## Hallazgos y correcciones

| Archivo | Problema | Corrección |
| --- | --- | --- |
| `app/layout.tsx` | Idioma declarado como `lang="es-PE"`; la verificación S10 exige `lang="es"`. | `lang="es"` (BCP 47 válido; el formato de fechas sigue usando `es-PE` en servidor). |
| `app/layout.tsx` | No existía mecanismo para saltar la navegación (SC 2.4.1). | Skip link `href="#contenido-principal"`, oculto con `sr-only` y visible con `focus-visible:not-sr-only` + anillo blanco sobre cobalto. |
| `app/(auth)/layout.tsx`, `app/(portal)/layout.tsx`, `app/(public)/layout.tsx` | Ningún `<main>` era destino del skip link. | `id="contenido-principal"` en los tres `<main>`. |
| `app/globals.css` | `--color-ink-muted: #6b7787` daba 4.55:1 sobre blanco y **4.02:1 sobre `--color-surface`** → incumple SC 1.4.3 en encabezados de tabla, avisos y código QR. | Token ajustado a `#5b6675` (5.83:1 / 5.15:1). Cambio único de token, sin tocar componentes. |
| `app/globals.css` | `--color-line` tiene 1.39:1 sobre blanco; usado como borde único de campos → incumple SC 1.4.11. | Nuevo `--color-field-border: #7e8b9b` (3.47:1 blanco / 3.06:1 superficie) aplicado por regla global **fuera de capas** a `input`/`select`/`textarea` de formularios, con borde cobalto en `:focus-visible`. `--color-line` queda documentado como decorativo. |
| `app/(auth)/login/login-form.tsx`, `app/(auth)/mfa/mfa-challenge.tsx`, `app/(auth)/mfa/mfa-enroll.tsx` | `outline-none` en los `<input>` anulaba el `:focus-visible` global: el foco solo cambiaba el borde (SC 2.4.7). | Eliminado `outline-none`; se conserva `focus:border-orion` y el anillo global de 2 px con offset 2 px. |
| `app/(public)/educacion/biblioteca.tsx` | Jerarquía `h1 → h3` sin `h2` intermedio (SC 1.3.1 / 2.4.6). | `<h3>` → `<h2>`; además los botones de filtro ya tenían `role="group"`, `aria-label` y `aria-pressed`. |
| 12 archivos con tablas (extranet, intranet, gestores y operaciones; 16 declaraciones de `<table>`, 65 `<th>`) | Tablas sin `<caption>` y encabezados sin `scope` → la relación celda/encabezado dependía solo de la posición visual. | `<caption className="sr-only">` descriptivo por tabla (el bloque dinámico usa `{bloque.titulo}`) y `scope="col"` en los 65 `<th>`. |
| `app/(portal)/extranet/documentos/descarga-documento.tsx` | Error de descarga mostrado en un `<span>` sin anuncio a lectores de pantalla (SC 4.1.3). | `role="alert"` en el mensaje de error. |
| `app/globals.css` (`--color-orion-light`) | `#6fa3e3` tiene solo 2.62:1 sobre blanco; no es apto como texto sobre fondos claros. | Se documentó su uso restringido a cobalto oscuro (4.57:1) y se añadió una prueba que prohíbe `text-orion-light` en TSX. No se cambia el token (no se usa en la app). |

Sin cambios en `lib/`, `supabase/`, `package.json`, `next.config.ts` ni `tests/s10/gherkin/**`.

## Contraste calculado (WCAG 2.2, fórmula de luminancia relativa sRGB)

Los valores se leen directamente de `app/globals.css` en la prueba; los colores Tailwind se toman de sus valores por defecto v4 usados en los TSX.

### Texto normal — umbral 4.5:1 (SC 1.4.3)

| Par | Ratio | Resultado |
| --- | ---: | --- |
| `--color-orion` (#0047ab) / blanco | 8.44:1 | ✅ |
| `--color-orion` / `--color-surface` (#eef1f5) | 7.45:1 | ✅ |
| `--color-orion-dark` (#00337a) / blanco | 11.97:1 | ✅ |
| `--color-ink-muted` (#5b6675) / blanco | 5.83:1 | ✅ (antes 4.55:1) |
| `--color-ink-muted` / `--color-surface` | 5.15:1 | ✅ (antes 4.02:1) |
| Blanco / `--color-orion` (botones primarios) | 8.44:1 | ✅ |
| Blanco / `--color-orion-dark` | 11.97:1 | ✅ |
| `#111827` (color base del body) / blanco | 17.74:1 | ✅ |
| `text-amber-800` / `bg-amber-50` | 6.84:1 | ✅ |
| `text-amber-700` / `bg-amber-50` | 4.84:1 | ✅ |
| `text-emerald-700` / `bg-emerald-50` | 5.21:1 | ✅ |
| `text-red-700` / `bg-red-50` | 5.91:1 | ✅ |

### Texto grande — umbral 3:1 (SC 1.4.3)

| Par | Ratio | Resultado |
| --- | ---: | --- |
| `--color-orion-light` (#6fa3e3) / `--color-orion-dark` | 4.57:1 | ✅ (también cumple 4.5:1) |
| `--color-orion` / `--color-surface` | 7.45:1 | ✅ |
| `--color-orion-light` / blanco | 2.62:1 | ⚠️ no usar como texto; prohibido por prueba estática |

### No textual — umbral 3:1 (SC 1.4.11)

| Par | Ratio | Resultado |
| --- | ---: | --- |
| `--color-field-border` / blanco | 3.47:1 | ✅ |
| `--color-field-border` / `--color-surface` | 3.06:1 | ✅ |
| Anillo de foco (`--color-orion`) / blanco | 8.44:1 | ✅ |
| Anillo de foco (`--color-orion`) / `--color-surface` | 7.45:1 | ✅ |
| `--color-line` / blanco (solo decorativo) | 1.39:1 | ⚠️ no delimita controles |

## Checklist WCAG 2.2

### Cubierto por pruebas automáticas

- [x] **1.3.1 Info and Relationships (A)**: `<label>` en todos los formularios, `<caption>` + `scope="col"` en las 16 declaraciones de tabla (17 tablas en runtime), jerarquía `h1 → h2` sin saltos.
- [x] **1.4.3 Contrast (Minimum) (AA)**: 12 pares de texto normal ≥4.5:1 y 2 pares de texto grande ≥3:1, calculados desde los tokens reales.
- [x] **1.4.10 Reflow / 1.4.4 Resize Text (AA)**: viewport `width=device-width, initialScale=1`, sin `user-scalable=no` ni `maximum-scale`.
- [x] **1.4.12 Text Spacing / Motion (AAA → buen práctica)**: regla `@media (prefers-reduced-motion: reduce)` que desactiva animaciones y `scroll-behavior: smooth`.
- [x] **1.4.11 Non-text Contrast (AA)**: bordes de campos y anillo de foco ≥3:1.
- [x] **2.4.1 Bypass Blocks (A)**: skip link presente y apuntando a los tres layouts.
- [x] **2.4.7 Focus Visible (AA)**: `:focus-visible` global con anillo cobalto; ausencia de `outline-none` verificada en todos los TSX.
- [x] **2.5.8 Target Size (Minimum) (AA)**: `min-width`/`min-height: 24px` en botones, `[role=button]` y campos de formulario (excepción de enlaces en texto).
- [x] **3.1.1 Language of Page (A)**: `lang="es"` en el layout raíz.
- [x] **3.3.1 Error Identification / 4.1.3 Status Messages (A/AA)**: `role="alert"`, `role="status"` y `aria-live="polite"` en mensajes de estado y error.
- [x] **4.1.2 Name, Role, Value (A)**: `aria-label` en checkboxes GAFI/OFAC, `aria-pressed` en filtros, `aria-live` en formularios, `role="group"` en el filtro de la biblioteca.

Las verificaciones estáticas adicionales viven en `tests/s10/accesibilidad/wcag2.test.ts` (5 pruebas) y se ejecutan con `npm test`.

### Pendiente de validación manual con navegador

- [ ] Ejecutar **axe DevTools/Lighthouse** en cada ruta (público, login, MFA, intranet y extranet), incluyendo estados vacíos y de error. No se añadió `@axe-core/playwright` ni un DOM de prueba para no introducir dependencias.
- [ ] Recorrido solo con teclado: orden de tabulación, que el skip link aparezca al enfocarlo y que ningún control quede inalcanzable (SC 2.1.1).
- [ ] **2.4.11 Focus Not Obscured (Minimum)**: comprobar que el anillo no quede tapado por cabeceras o contenedores con `overflow-x-auto`.
- [ ] Comprobación visual del zoom al 200 % y 400 % y del modo forced-colors (el bloqueo de zoom ya está descartado por código).
- [ ] Lectores de pantalla (VoiceOver/NVDA): anuncio de `caption` de tablas, mensajes `aria-live` y etiquetas de los campos de carga de archivos.
- [ ] `prefers-reduced-motion`: `html { scroll-behavior: smooth; }` sigue activo sin consulta de movimiento reducido (SC 2.3.3 es AAA, pero conviene revisarlo).
- [ ] Revisar el foco en el botón primario cobalto: el anillo se dibuja con offset sobre la tarjeta blanca; verificar visualmente que no se confunde con el borde del botón.

## Verificación

- `npm test`: la suite `tests/s10/accesibilidad/contraste.test.ts` pasa **24/24** y la nueva `wcag2.test.ts` pasa **5/5**. Estado final del repositorio: **174 pasadas + 6 omitidas** (180; las 6 omitidas requieren credenciales/OAuth/TOTP/SFTP reales; ver `S10_Gherkin_E2E.md`).
- `npm run lint`: **0 errores y 0 advertencias**.
- `npm run typecheck`: **0 errores** (`TS2345` sobre `AssuranceLevel` resueltos en el commit final de S10).

Nota: las líneas anteriores describían un estado intermedio mientras las suites E2E/Gherkin se escribían en paralelo; se actualizan al estado verificado del cierre de S10.
