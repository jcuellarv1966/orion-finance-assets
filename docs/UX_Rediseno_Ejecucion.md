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

### Próximo sprint

**S13 · Navegación y layout responsive** (13 pts): menú móvil, estado activo,
breadcrumbs/sidebar, footer, hero con imagen y breakpoints `md`/`xl`.
