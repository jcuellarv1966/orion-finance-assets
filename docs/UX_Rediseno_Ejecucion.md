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

### Próximo sprint

**S14 · Pantallas públicas y autenticación** (16 pts): inicio, institucional,
educación, seminarios, legal, login/MFA y `EmptyState`.
