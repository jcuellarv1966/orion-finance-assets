# Sistema visual ORIÓN · S12

Estado: **cimientos creados**. Las primitivas están disponibles en `components/ui/`
y se migrarán a las pantallas en S14–S15. Consulta `docs/UX_Rediseno_Plan.md`
y `docs/UX_Rediseno_Sprints.md`.

## 1. Tokens (`app/globals.css`)

| Token | Valor | Uso |
|---|---|---|
| `--color-orion` | `#0047ab` | Marca, CTA primario, foco |
| `--color-orion-dark` | `#00337a` | Hover y titulares |
| `--color-orion-soft` | `#e8f0fb` | Fondos de callout y estado activo |
| `--color-orion-light` | `#6fa3e3` | Solo sobre cobalto oscuro (4.57:1) |
| `--color-surface` | `#eef1f5` | Fondo de página |
| `--color-surface-2` | `#f8fafc` | Paneles alternos |
| `--color-ink-muted` | `#5b6675` | Texto secundario (5.15:1 sobre superficie) |
| `--color-field-border` | `#7e8b9b` | Bordes de campos (3.47:1) |
| `--color-line` | `#d5dbe3` | Bordes decorativos |
| `--radius-card` | `16px` | Tarjetas |
| `--radius-control` | `10px` | Botones y campos |
| `--shadow-card` / `--shadow-raised` | `0 2px 8px …` / `0 12px 28px …` | Elevación sutil |
| `--font-inter` | `next/font/google` | Tipografía autohospedada |

## 2. Escala tipográfica

| Nivel | Clases Tailwind | Uso |
|---|---|---|
| Metadato | `text-sm` (14 px) | Eyebrow, etiquetas, ayuda |
| Cuerpo | `text-base` (16 px) | Párrafos y campos |
| Lead | `text-lg` (18 px) | Introducción de sección |
| H2 | `text-2xl` (24 px) | Titulares de tarjeta/página |
| H1 | `text-4xl` (36 px) | Titular principal (responsive `sm:text-5xl`) |

Regla: **mínimo 12 px** para texto; evitar `text-[10px]`/`text-[11px]`.

## 3. Espaciado y ritmo

- Secciones: `space-y-6`.
- Rejillas: `grid gap-4 sm:grid-cols-2` / `sm:grid-cols-3` / `lg:grid-cols-4`.
- Tarjetas: `p-5`; celdas de tabla: `px-5 py-3`.
- Contenedores: `max-w-6xl` público, `max-w-md` auth, `w-full` portal.

## 4. Componentes

| Componente | API mínima | Notas |
|---|---|---|
| `Button` | `variant: primary\|secondary\|ghost`, `size: sm\|md`, `icon?` | `type="button"` por defecto; deshabilitado con `opacity-60` |
| `IconButton` | `label` (obligatorio), `variant`, `children` | Fuerza `aria-label` y `title` |
| `Card` | `padded?`, `interactive?` | `interactive` añade hover elevado |
| `StatCard` | `label`, `value`, `hint?`, `icon?` | Icono decorativo (`aria-hidden`) |
| `Badge` | `tone: neutral\|info\|success\|warning\|danger` | Estados alineados con `lib/domain` |
| `Input` / `Select` / `Textarea` | props nativas + `ref` | Borde accesible y foco cobalto |
| `Label` | props nativas de `<label>` | `mb-1.5`, texto semibold |

Todos viven en `components/ui/` y usan `cn()` para clases condicionales.
Los iconos son de `lucide-react` (MIT), 20–24 px, `strokeWidth={1.75}` y
`aria-hidden` cuando son decorativos.

## 5. Reglas de uso

1. No duplicar markup de botón/tarjeta/campo: usar primitivas.
2. Un botón primario por vista; el resto secundario o ghost.
3. Estados siempre visibles: `role="status"` para información, `role="alert"` para errores.
4. Todo icono que represente una acción lleva texto o `label`.
5. No introducir `outline-none`: el foco global de 2 px es obligatorio.
6. Imágenes libres se descargan a `public/images/` y se registran en `docs/evidencia/creditos_imagenes.md`.

## 6. Verificación de S12

- `npm run verify`: lint, tipos, pruebas y build sin errores.
- Lighthouse/axe: sin regresión respecto a S11.
-Esta documentación es la fuente de verdad visual para S13–S16.
