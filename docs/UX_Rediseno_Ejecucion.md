# Ejecución del rediseño visual · ORIÓN

Seguimiento de los sprints **S12–S16** definidos en `docs/UX_Rediseno_Sprints.md`.

---

## S12 · Cimientos del sistema visual

**Estado:** completado · **Fecha:** 26/11/2026 · **Puntos:** 13/13.

| ID | Tarea | Estado |
|---|---|---|
| UX-01 | Tokens ampliados en `app/globals.css` | ✅ |
| UX-02 | Inter cargada con `next/font/google` | ✅ |
| UX-03 | `lucide-react` instalado y set base definido | ✅ |
| UX-04 | `Button` e `IconButton` | ✅ |
| UX-05 | `Card`, `StatCard` y `Badge` | ✅ |
| UX-06 | `Input`, `Select`, `Textarea`, `Label` | ✅ |
| UX-07 | `loading.tsx`, `error.tsx`, `not-found.tsx` | ✅ |
| UX-08 | `docs/UX_Design_System.md` | ✅ |

### Verificación

- `npm run verify`: lint ✅ · typecheck ✅ · **174 aprobadas + 6 omitidas** ✅ · build ✅.
- `npm audit`: 0 vulnerabilidades.
- Axe en `/` y `/login`: **0 violaciones** WCAG 2.0/2.1/2.2.
- Lighthouse accessibility en `/`: **100/100**, 0 fallos.
- Inter autohospedada: `document.fonts.check("16px Inter") === true` y CSP `font-src 'self' data:` sin cambios.
- Health local: `sprint S10`, `environment development`.

### Notas

- Se ajustó `tests/s10/accesibilidad/contraste.test.ts` para aceptar atributos
  adicionales en `<html>` (`<html lang="es" className=…>`), manteniendo la
  comprobación de `lang="es"`.
- La instalación de `lucide-react` disparó el conocido bug de dependencias
  opcionales de npm con `rolldown`; se resolvió regenerando `node_modules` y
  `package-lock.json` desde cero.
- Las primitivas están creadas pero **aún no migradas a las pantallas**: esa
  migración corresponde a S14 y S15.

---

## S13 · Navegación y layout responsive

**Estado:** completado · **Fecha:** 26/11/2026 · **Puntos:** 13/13.

| ID | Tarea | Estado |
|---|---|---|
| UX-09 | Menú móvil colapsable con `aria-expanded`, `Escape` y foco de retorno | ✅ |
| UX-10 | Estado activo en navegación pública (`aria-current="page"`) | ✅ |
| UX-11 | Breadcrumbs en `(portal)` | ✅ |
| UX-12 | Footer consistente con enlaces de ≥ 24 px | ✅ |
| UX-13 | Hero con imagen local y CTA con iconos | ✅ |
| UX-14 | Breakpoints `md`/`xl` y grids fluidos en layouts | ✅ |
| UX-15 | Matriz de capturas PC/tablet/móvil actualizada | ✅ |

### Verificación

- `npm run verify`: lint ✅ · typecheck ✅ · **174 aprobadas + 6 omitidas** ✅ · build ✅.
- Menú móvil en 390 px: `aria-expanded` pasa de `false` a `true`, la navegación se
  muestra, `Escape` la cierra y devuelve el foco al botón. `aria-current="page"`
  presente en «Inicio».
- Imagen del hero cargada con `next/image` desde `public/images/hero-orion.jpg`
  (Unsplash License, crédito registrado).
- Axe en `/` y `/login`: **0 violaciones**. Lighthouse accessibility en `/`: **100/100**.
- `scrollWidth == clientWidth` en 390, 820 y 1440 px para las 4 rutas auditadas.
- Objetivos < 24 px: de 10 pasó a **1**, y ese único elemento es el skip link
  `sr-only` (visible solo al enfocarse), por lo que no afecta la interacción.
- Evidencia: `docs/evidencia/ui_audit.json` y `docs/evidencia/ui-shots/`.

### Notas

- Se eligió **breadcrumbs** en lugar de sidebar en el portal para no alterar la
  estructura de las 9 pantallas autenticadas en este sprint; la navegación
  lateral puede evaluarse en S15.
- La imagen se descargó y versionó localmente; no se usa hotlinking.

---

## S14 · Pantallas públicas y autenticación

**Estado:** completado · **Fecha:** 26/11/2026 · **Puntos:** 16/16.

| ID | Tarea | Estado |
|---|---|---|
| UX-16 | Inicio e institucional con `Card`, iconos y jerarquía clara | ✅ |
| UX-17 | Educación con chips con iconos, miniaturas y grid `sm:grid-cols-2 lg:grid-cols-3` | ✅ |
| UX-18 | Seminarios con fecha destacada, badge de cupo y tarjeta compacta | ✅ |
| UX-19 | Legal con tabla de contenidos lateral en PC y tipografía legible | ✅ |
| UX-20 | Login y MFA con iconos de proveedor/campo/error y `role="status"` consistente | ✅ |
| UX-21 | `EmptyState` y validación visual en rutas públicas | ✅ |

### Verificación

- `npm run verify`: lint ✅ · typecheck ✅ · **174 aprobadas + 6 omitidas** ✅ · build ✅.
- Axe en 6 rutas (`/`, `/login`, `/institucional`, `/educacion`, `/seminarios`, `/legal`)
  en PC y móvil: **0 violaciones** en las 12 combinaciones.
- Lighthouse accessibility: **100/100** en `/` y `/login`.
- Capturas de revisión en `docs/evidencia/ui-shots/s14/` (6 rutas × PC y móvil).
- Se ajustó `tests/s10/accesibilidad/contraste.test.ts` para aceptar el
  componente `<Label>` del sistema visual además de `<label>` nativo.

### Notas

- Las primitivas de `components/ui/` se usan por primera vez en pantallas reales.
- El formulario de seminarios conserva `role="status"` y `aria-live="polite"`;
  el de login conserva `role="alert"` y ahora muestra iconografía.
- Durante la captura inicial se detectó un conflicto entre el servidor de
  desarrollo y `next start` por compartir `.next`; se recapturó todo contra el
  servidor de desarrollo activo.

---

## S15 · Pantallas autenticadas y feedback

**Estado:** completado · **Fecha:** 26/11/2026 · **Puntos:** 18/18.

| ID | Tarea | Estado |
|---|---|---|
| UX-22 | `StatCard` en KPIs de intranet, operaciones, extranet y cartera | ✅ |
| UX-23 | `Tabs` para las 5 tablas de operaciones (3 grupos) | ✅ |
| UX-24 | Modal de confirmación en la revisión KYC | ✅ |
| UX-25 | Gestor documental con `Skeleton` durante el registro | ✅ |
| UX-26 | Extranet con componentes comunes (`StatCard`, `DataTable`, `Card`) | ✅ |
| UX-27 | `DataTable` con vista tarjeta en móvil para pagarés, estados y documentos | ✅ |
| UX-28 | `Modal` de firma, `ToastProvider` y `Skeleton` global | ✅ |

### Verificación

- `npm run verify`: lint ✅ · typecheck ✅ · **174 aprobadas + 6 omitidas** ✅ · build ✅.
- 0 llamadas `window.alert()` en código ejecutable (solo queda una mención en un comentario).
- Axe en `/` y `/login`: **0 violaciones**; 0 errores JavaScript con el `ToastProvider` montado.
- `npm audit`: 0 vulnerabilidades.

### Limitación

Las rutas autenticadas (`/intranet/**`, `/extranet/**`) requieren una sesión con `aal2`;
sin credenciales de prueba no se pudo ejecutar axe sobre ellas en este entorno. La
verificación fue estática y de compilación, más la comprobación de que las primitivas
y los componentes nuevos no rompen las rutas públicas.

### Próximo sprint

**S16 · Gráficos, pulido y cierre visual** (10 pts): logo/favicon/OG, imágenes libres
con créditos, iconos aplicados, microinteracciones y matriz final de capturas.
