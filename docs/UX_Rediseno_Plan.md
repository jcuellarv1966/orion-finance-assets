# Auditoría de interfaz y plan de rediseño ORIÓN

**Fecha:** 26/11/2026 · **Alcance:** 35 componentes `.tsx` de `app/` (4 layouts, 20 páginas, 11 componentes cliente) · **Stack:** Next 16.4.6, React 19, Tailwind 4.3.5.

**Objetivo:** una interfaz elegante, minimalista y responsive, legible y ordenada en PC, tablet y smartphone, con gráficos, iconos y elementos visuales que faciliten la interacción, sin comprometer la accesibilidad WCAG 2.2 ya certificada ni el carácter institucional de ORIÓN.

**Secuencia de ejecución:** `docs/UX_Rediseno_Sprints.md` (sprints S12–S16 derivados de las fases F0–F3).

---

## 1. Metodología de la auditoría

1. **Inventario estático:** lectura de layouts, páginas, componentes cliente, `globals.css`, tokens, assets y patrón de clases responsivas.
2. **Auditoría en ejecución:** capturas reales con Playwright + Chrome a **1440×900 (PC)**, **820×1180 (tablet)** y **390×844 (móvil)** de `/`, `/login`, `/institucional` y `/educacion`.
3. **Métricas en navegador:** `scrollWidth` vs `clientWidth`, tamaño de fuentes, objetivos táctiles, imágenes sin `alt`, contenedores con scroll horizontal.
4. **Evidencia previa reutilizada:** Lighthouse 100/100, axe sin violaciones y árbol ARIA verificado en S11.

Resultados crudos de la auditoría visual: `docs/evidencia/ui_audit.json` y capturas en `docs/evidencia/ui-shots/`.

---

## 2. Hallazgos

### 2.1 Identidad visual y composición

| Hallazgo | Evidencia | Impacto |
|---|---|---|
| Estética correcta pero muy plana: texto + tarjetas blancas sobre fondo gris, sin imágenes ni ilustraciones | Capturas de inicio e institucional | Baja diferenciación y poco gancho visual |
| No hay logo, favicon ni imagen Open Graph servidos | `public/` solo contiene `.gitkeep` | Marca incompleta en pestañas, redes y enlaces |
| `Inter` está declarado en `--font-sans` pero **nunca se carga** (sin `next/font` ni archivos locales) | `app/globals.css` | La tipografía real es la del sistema; se pierde consistencia |
| Gran espacio vacío en pantallas institucionales | `/institucional` en PC: contenido en la mitad superior | Sensación de página inconclusa |
| No hay estado activo en la navegación pública | `app/(public)/layout.tsx` | El usuario no sabe dónde está |

### 2.2 Responsive

| Hallazgo | Evidencia | Impacto |
|---|---|---|
| No existe menú móvil; la navegación se parte en dos líneas en 390 px | Captura móvil de inicio | Ocupa altura útil y se ve poco ordenado |
| Solo se usan breakpoints `sm:` (22 veces) y `lg:` (7); **`md:` y `xl:` no se usan** | Conteo en `app/**/*.tsx` | Salto de diseño grande entre 640 px y 1024 px |
| **9 de 16 tablas no tienen `overflow-x-auto`** | Operaciones (3), tesorería, cartera, pagarés (8 columnas), estados, documentos, firma | Riesgo de desbordamiento en móvil/tablet |
| No hay capturas de prueba móviles en el material del tutorial | 29 PNG de `scripts/tutorial/screens/` son 1920×1080 | No hay evidencia visual de los layouts pequeños |
| No desbordamiento horizontal medido en las rutas públicas | `scrollW == clientW` en 390/820/1440 | Buenos cimientos; el riesgo está en las tablas autenticadas |

### 2.3 Sistema de componentes y consistencia

- No existe `components/` ni biblioteca de UI: **Botón, tarjeta, badge, tabla y estados se repiten como markup duplicado** en 11 componentes cliente y 20 páginas.
- No hay `loading.tsx`, `error.tsx` ni `not-found.tsx` propios; el feedback es solo texto inline y cambio de etiqueta del botón (`Enviando…`, `Aprobando…`).
- `extranet/documentos/firma/page.tsx` usa `window.alert()` como placeholder de firma digital.
- Helpers de estados de badges viven en `lib/domain/{intranet,kyc,soporte}.ts`, mezclando dominio con presentación.
- No hay iconos: el botón de Google usa una letra `G`, y no hay un solo `<svg>` en `app/`.

### 2.4 Interacción y jerarquía

- El panel `(portal)` no tiene sidebar, breadcrumbs ni navegación entre secciones; solo la barra superior de sesión y las tarjetas del hub.
- Tablas densas: pagarés (8 columnas), KYC (6 columnas con checkboxes y campos inline) y operaciones (5 tablas apiladas).
- Tipografía secundaria muy pequeña: `text-[10px]`, `text-[11px]` y `text-xs` frecuentes; se midieron 4 textos por debajo de 12 px en `/login` y 6 en `/educacion` en los tres formatos.
- En los tres formatos se detectaron **10 objetivos interactivos por debajo de 24 px** en inicio, institucional y educación (enlaces de nav/footer), aunque la regla global CSS ya exige 24 px para botones y campos.
- Hay estados vacíos en casi todas las tablas, pero no estados de carga, esqueletos ni notificaciones tipo toast.

### 2.5 Gráficos e imágenes

- `/public/` no tiene imágenes; la única imagen en código es el QR TOTP generado en base64.
- No hay librería de iconos ni de gráficos; el único gráfico es un CSS de barras en `extranet/cartera`.
- La CSP permite `img-src https:` y `data:`, pero no hay `remotePatterns` en `next.config.ts` para `next/image` remoto.

### 2.6 Accesibilidad (mantener como mínimo)

- Ya existen skip link, `lang="es"`, foco visible, etiquetas, `role=alert/status`, captions y `scope=col` en 16 tablas, zoom permitido y `prefers-reduced-motion`.
- Cualquier rediseño debe conservar: contraste ≥ 4.5:1, objetivos ≥ 24×24 px, orden de foco y las 174 pruebas en verde.

---

## 3. Principios del rediseño

1. **Minimalismo institucional:** una sola idea por pantalla, mucho espacio en blanco, cobalto como acento y grises cálidos como soporte.
2. **Legibilidad primero:** escala tipográfica clara (14/16/18/24/32/40), interlineado 1.5, longitud de línea ≤ 75 caracteres y contraste verificado.
3. **Responsive de verdad:** móvil como diseño base; tablas se transforman en tarjetas o se agrupan por contexto; navegación colapsable.
4. **Sistema antes que páginas:** primitivas reutilizables para evitar divergencias.
5. **Gráficos con propósito:** imágenes solo donde aporten confianza o contexto; iconos para reconocimiento rápido, nunca decorativos sin significado.
6. **Feedback visible:** estados vacíos, de carga, de éxito y de error claros y accesibles.
7. **Cero regresión:** cada fase se cierra con `npm run verify`, Lighthouse y axe.

---

## 4. Propuesta de sistema visual

### 4.1 Tokens (ampliar `app/globals.css`)

| Token | Valor propuesto | Uso |
|---|---|---|
| `--color-orion` / `--color-orion-dark` | `#0047ab` / `#00337a` | Marca y acento (sin cambios) |
| `--color-orion-soft` | `#e8f0fb` | Fondos de callout y estados activos |
| `--color-surface` / `--color-surface-2` | `#eef1f5` / `#f8fafc` | Fondo y paneles alternos |
| `--color-ink` / `--color-ink-muted` | `#111827` / `#5b6675` | Texto principal y secundario |
| `--color-line` / `--color-field-border` | `#d5dbe3` / `#7e8b9b` | Bordes decorativos y de campos |
| `--radius-card` / `--radius-control` | `16px` / `10px` | Consistencia de esquinas |
| `--shadow-card` / `--shadow-raised` | `0 2px 8px rgba(11,31,58,.06)` / `0 12px 28px rgba(11,31,58,.12)` | Elevación sutil |

Escala tipográfica: `text-sm` 14 px (secundario), `base` 16 px (cuerpo), `lg` 18 px (lead), `2xl` 24 px (h2), `4xl` 36 px (h1). Evitar `text-[10px]`/`text-[11px]`; mínimo 12 px solo para metadatos no esenciales.

### 4.2 Tipografía

- Incorporar **Inter** con `next/font/google` (autohospedada en build) o `next/font/local` con los `.woff2` versionados en `public/fonts/`.
- Mantener `system-ui` como fallback y el `lang="es"` actual.

### 4.3 Iconografía y gráficos

- Añadir **`lucide-react`** (MIT, tree-shakeable): iconos lineales de 20–24 px, `strokeWidth=1.75`, `aria-hidden` cuando sean decorativos y `aria-label` cuando sean la única acción.
- Reemplazar la `G` del login por el icono de Google o un SVG autorizado, y los botones de descargar/subir/aprobar por iconos + texto.
- Definir un set mínimo: `ShieldCheck`, `BookOpen`, `CalendarDays`, `FileText`, `Wallet`, `TrendingUp`, `Users`, `Download`, `Upload`, `Check`, `X`, `Menu`, `ChevronRight`, `LogOut`.
- Para el gráfico de cartera, mantener CSS puro pero con barras accesibles (`role="img"`, `aria-label` con porcentajes) y tooltip nativo; **no incorporar una librería de charts** en esta fase.

### 4.4 Imágenes

- Política: **descargar y versionar** las imágenes en `public/images/` (mejor que hotlink): evita dependencias externas, mejora caché y cumple CSP sin `remotePatterns`.
- Fuentes libres sugeridas: **Unsplash** (licencia Unsplash) y **Pexels** (licencia Pexels). Registrar cada imagen en `docs/evidencia/creditos_imagenes.md` con autor, URL y licencia.
- Usos previstos: hero público (ciudad/arquitectura u oficina neutra), tarjetas de educación y seminarios, ilustración vacía de "sin datos", avatar institucional y OG image.
- Todas con `next/image`, `alt` descriptivo, `sizes` por breakpoint y `loading="lazy"` salvo el hero (priority).

### 4.5 Componentes base (nuevo `components/ui/`)

`Button`, `IconButton`, `Card`, `Badge`, `Input`, `Select`, `Textarea`, `Table`, `DataTable` (con vista tarjeta en móvil), `EmptyState`, `Skeleton`, `ToastProvider`, `Modal`, `Breadcrumbs`, `NavLink`, `StatCard`.

---

## 5. Plan de trabajo por fases

| Fase | Duración | Puntos | Contenido | Criterio de cierre |
|---|---:|---:|---|---|
| **F0 · Cimientos** | 1 semana | 13 | Tokens de color/tipografía/radius/sombra; cargar Inter; instalar `lucide-react`; crear `components/ui/` y migrar botón/tarjeta/badge/input; `loading.tsx`/`error.tsx`/`not-found.tsx` | `npm run verify` + Lighthouse/axe sin regresión; tokens documentados |
| **F1 · Navegación y layout** | 1 semana | 13 | Menú móvil con `Menu`/`X` y foco atrapado; estado activo en nav pública; sidebar o breadcrumbs en portal; footer consistente; hero con imagen y CTA; breakpoints `md:`/`xl:` | Capturas PC/tablet/móvil sin desbordamiento; nav usable con teclado |
| **F2 · Pantallas críticas** | 2 semanas | 34 | Rediseñar inicio, institucional, educación, seminarios, login/MFA; KPI cards y tablas de intranet; tablas de extranet con vista tarjeta en móvil; gráfico de cartera; empty/loading/toast; sustituir `alert()` por modal de firma | 16 tablas con wrapper o vista móvil; 0 `window.alert`; estados de carga visibles |
| **F3 · Gráficos y pulido** | 1 semana | 10 | Logo, favicon, OG image; imágenes libres versionadas con créditos; iconos en acciones; microinteracciones; matriz de capturas 3 formatos; informe final | Lighthouse ≥ 100 en rutas públicas, axe 0 violaciones, 174 pruebas en verde |

**Total estimado:** 5 semanas · 70 puntos · 1 squad (1 frontend, 1 diseño/UX a tiempo parcial, QA).

### Orden de dependencias

```mermaid
flowchart LR
  F0[F0 Cimientos] --> F1[F1 Navegación y layout]
  F0 --> F2[F2 Pantallas críticas]
  F1 --> F2
  F2 --> F3[F3 Gráficos y pulido]
  F3 --> V[Validación y release UI]
```

---

## 6. Matriz por pantalla

| Pantalla | Situación actual | Propuesta |
|---|---|---|
| Inicio público | Texto + 3 tarjetas, sin imagen | Hero con imagen local, eyebrow, H1, lead, 2 CTA con icono; 3 tarjetas con icono y microcopy; franja de confianza |
| Institucional | 2 tarjetas y mucho vacío | Cabecera con imagen sutil; secciones con iconos; línea de tiempo/valores; CTA a legal y seminarios |
| Educación | Filtros + 6 tarjetas | Filtros como chips con icono; cuadrícula `sm:grid-cols-2 lg:grid-cols-3`; tarjetas con miniatura |
| Seminarios | Tarjetas con formulario | Card de evento con fecha destacada, badge de cupo y formulario compacto con validación visual |
| Login/MFA | Tarjeta centrada correcta | Mantener; añadir icono de proveedor, enlace "Ver estado de seguridad" y mensajes de error con icono |
| Intranet / Panel | 3 KPIs + tabla | `StatCard` con icono y tendencia; tabla con `DataTable` y vista tarjeta en móvil |
| Operaciones | 5 tablas apiladas | Agrupar en pestañas (`Tabs`) por conciliación / órdenes / posiciones; una tabla visible a la vez |
| Cumplimiento | Formulario + tabla 6 col | Wizard corto o formulario en `lg:grid-cols-4`; tabla con acciones agrupadas y modal de revisión |
| Extranet / Cartera | Barras CSS + tabla | Barras con etiquetas y porcentajes; tabla responsive; tarjeta resumen con TWR |
| Pagarés | Tabla de 8 columnas | En móvil, cada pagaré como tarjeta con etiquetas; en PC, tabla con columnasPrioritarias |
| Firma | `window.alert()` | `Modal` accesible con resumen del mandato, casilla de confirmación y foco gestionado |

---

## 7. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Regresión de accesibilidad | Cada componente nuevo reutiliza los tokens verificados; CI con axe + Lighthouse por ruta |
| Imágenes externas sin licencia o caídas | Descargar a `public/images/`, registrar créditos y licencia, usar `next/image` local |
| CSP bloquea fuentes/iconos remotos | `next/font` autohospedado; iconos como componentes React (SVG inline); CSP sin cambios |
| Rendimiento por imágenes o dependencias | `next/image`, `sizes`, lazy loading; `lucide-react` importado por icono |
| Tablas densas en móvil | `DataTable` con vista tarjeta; nunca scrolling horizontal oculto sin indicación visual |
| Cambio visual durante el cierre de S11 | Fase 0 no altera markup visible; rediseño se ejecuta detrás de revisiones por fase |

---

## 8. Métricas de aceptación

- Lighthouse *Accessibility* ≥ 100 y *Best Practices* ≥ 95 en `/`, `/login` e `/institucional`.
- axe: 0 violaciones WCAG 2.0/2.1/2.2 en las rutas auditadas.
- `npm test`: 174 aprobadas + 6 omitidas (sin regresión); `npm run build` correcto.
- `scrollWidth == clientWidth` en 390, 820 y 1440 px para las 20 rutas.
- 0 elementos interactivos por debajo de 24×24 px en las rutas públicas.
- 0 `window.alert()` y 0 tablas sin estrategia móvil.
- Matriz de capturas actualizada en `docs/evidencia/ui-shots/` para los 3 formatos.

---

## 9. Entregables de cada fase

- F0: tokens, `Inter`, componentes base, estados globales.
- F1: layout responsivo, menú móvil, navegación y hero。
- F2: pantallas rediseñadas y componentes de feedback.
- F3: assets gráficos, créditos, capturas e informe `docs/UX_Rediseno_Ejecucion.md`.
