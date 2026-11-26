# Secuencia de Sprints · Rediseño visual ORIÓN

**Plan de origen:** `docs/UX_Rediseno_Plan.md` (fases F0–F3, 70 puntos, 5 semanas).
**Convención:** se continúa la numeración histórica del proyecto (`S12`–`S16`). Cada sprint dura **1 semana**.

> Los sprints son propuestos y no están ejecutados. Su objetivo es implementar el
> rediseño sin romper la accesibilidad WCAG 2.2 ni las 174 pruebas actuales. El
> cierre de S11 y el release `v1.0` son independientes de esta secuencia, aunque
> el release final debe esperar a ambos.

---

## 1. Vista general

| Sprint | Nombre | Fase | Puntos | Semana | Depende de |
|---|---|---|---:|---:|---|
| **S12** | Cimientos del sistema visual | F0 | 13 | 1 | — |
| **S13** | Navegación y layout responsive | F1 | 13 | 2 | S12 |
| **S14** | Pantallas públicas y autenticación | F2-a | 16 | 3 | S12, S13 |
| **S15** | Pantallas autenticadas y feedback | F2-b | 18 | 4 | S12, S13 |
| **S16** | Gráficos, pulido y cierre visual | F3 | 10 | 5 | S14, S15 |

**Total:** 70 puntos · 5 sprints · 1 squad (frontend + UX parcial + QA).

```mermaid
flowchart LR
  S12[S12 Cimientos] --> S13[S13 Navegación y layout]
  S12 --> S14[S14 Públicas y auth]
  S12 --> S15[S15 Autenticadas y feedback]
  S13 --> S14
  S13 --> S15
  S14 --> S16[S16 Gráficos y cierre]
  S15 --> S16
```

---

## 2. S12 · Cimientos del sistema visual

**Objetivo:** crear el sistema de diseño reutilizable antes de tocar pantallas.

| ID | Tarea | Pts |
|---|---|---:|
| UX-01 | Ampliar tokens en `app/globals.css`: `--color-orion-soft`, superficie alterna, radius y sombras; documentar escala tipográfica 14/16/18/24/36 | 2 |
| UX-02 | Cargar **Inter** con `next/font/google` (o `next/font/local` con `.woff2` versionados), manteniendo `system-ui` como fallback | 2 |
| UX-03 | Instalar `lucide-react` y definir el set base de iconos (20–24 px, `strokeWidth=1.75`) | 1 |
| UX-04 | Primitivas `Button` e `IconButton` en `components/ui/` | 2 |
| UX-05 | Primitivas `Card`, `Badge` y `StatCard` | 2 |
| UX-06 | Primitivas `Input`, `Select`, `Textarea` y `Label` | 2 |
| UX-07 | `loading.tsx`, `error.tsx` y `not-found.tsx` globales con estados vacíos/Error accesibles | 1 |
| UX-08 | Documentar el sistema en `docs/UX_Design_System.md` | 1 |

**Entregables:** `components/ui/`, `app/globals.css` ampliado, `docs/UX_Design_System.md`.
**DoD:** `npm run verify` en verde · Lighthouse/axe sin regresión · tokens y componentes documentados · 0 cambios visuales rompientes en pantallas existentes.

---

## 3. S13 · Navegación y layout responsive

**Objetivo:** que la aplicación se navegue igual de bien en 390, 820 y 1440 px.

| ID | Tarea | Pts |
|---|---|---:|
| UX-09 | Menú móvil colapsable (`Menu`/`X`) con `aria-expanded`, foco gestionable y cierre con `Escape` | 3 |
| UX-10 | Estado activo en la navegación pública (`aria-current="page"`) | 1 |
| UX-11 | Sidebar o breadcrumbs en `(portal)` para intranet/extranet | 3 |
| UX-12 | Footer consistente y enlaces legales con tamaño táctil ≥ 24 px | 1 |
| UX-13 | Hero público con imagen local, eyebrow, H1, lead y 2 CTA con icono | 2 |
| UX-14 | Ajustar breakpoints `md:`/`xl:` y grids fluidos en layouts | 2 |
| UX-15 | Matriz de capturas inicial en `docs/evidencia/ui-shots/` para 3 formatos | 1 |

**Entregables:** layouts actualizados, menú móvil, hero, capturas.
**DoD:** `scrollWidth == clientWidth` en 390/820/1440 · navegación usable solo con teclado · 0 enlaces < 24 px en nav/footer · axe 0 violaciones.

---

## 4. S14 · Pantallas públicas y autenticación

**Objetivo:** primera impresión elegante, legible y con gráficos con propósito.

| ID | Tarea | Pts |
|---|---|---:|
| UX-16 | Rediseñar inicio e institucional con `Card`, iconos y jerarquía clara | 4 |
| UX-17 | Educación: filtros tipo chip + cuadrícula `sm:grid-cols-2 lg:grid-cols-3` con miniaturas | 3 |
| UX-18 | Seminarios: fecha destacada, badge de cupo y formulario compacto | 4 |
| UX-19 | Legal: anclas, tipografía y tabla de contenidos lateral en PC | 1 |
| UX-20 | Login y MFA: icono de proveedor, errores con icono y `role=status` consistente | 3 |
| UX-21 | `EmptyState` y validación visual en las rutas públicas | 1 |

**Entregables:** 6 rutas públicas + auth rediseñadas.
**DoD:** Lighthouse ≥ 100 y axe 0 en `/`, `/login`, `/institucional`, `/educacion`, `/seminarios`, `/legal` · textos ≥ 12 px · capturas de review por ruta.

---

## 5. S15 · Pantallas autenticadas y feedback

**Objetivo:** orden y legibilidad en las pantallas densas, con estados de interacción claros.

| ID | Tarea | Pts |
|---|---|---:|
| UX-22 | `StatCard` con icono para KPIs de intranet y extranet | 2 |
| UX-23 | Operaciones: `Tabs` para las 5 tablas (conciliación / TWR / programadas / órdenes / posiciones) | 4 |
| UX-24 | Cumplimiento: KYC con modal de revisión y tabla compacta | 4 |
| UX-25 | Gestor documental con primitivas y estados de carga | 2 |
| UX-26 | Extranet: cartera, estados y documentos con componentes comunes | 3 |
| UX-27 | `DataTable` con vista tarjeta en móvil para pagarés y tablas anchas | 2 |
| UX-28 | `Modal` de firma (sustituye `window.alert()`), `ToastProvider` y `Skeleton` global | 2 |

**Entregables:** 9 rutas autenticadas, 0 `window.alert()`, feedback global.
**DoD:** 16 tablas con wrapper o vista tarjeta · 0 alertas nativas · estados vacío/carga/éxito/error visibles · `npm test` sin regresión · axe 0 en rutas autenticadas de prueba.

---

## 6. S16 · Gráficos, pulido y cierre visual

**Objetivo:** marca completa y evidencia final del rediseño.

| ID | Tarea | Pts |
|---|---|---:|
| UX-29 | Logo SVG, favicon, `opengraph-image` y manifest | 2 |
| UX-30 | Imágenes libres (Unsplash/Pexels) descargadas en `public/images/` + `docs/evidencia/creditos_imagenes.md` | 3 |
| UX-31 | Iconos aplicados a acciones y estados en todas las pantallas | 2 |
| UX-32 | Microinteracciones sutiles (hover, transiciones) respetando `prefers-reduced-motion` | 1 |
| UX-33 | Matriz final de capturas + Lighthouse/axe + informe `docs/UX_Rediseno_Ejecucion.md` | 2 |

**Entregables:** assets gráficos, créditos, informe de ejecución.
**DoD:** Lighthouse ≥ 100 / Best Practices ≥ 95 · axe 0 · 174 pruebas en verde · 0 regresión de CSP · release visual aprobado.

---

## 7. Reglas transversales de cada sprint

1. **Cero regresión:** todo sprint cierra con `npm run verify`, Lighthouse y axe sobre las rutas tocadas.
2. **Accesibilidad primero:** no se introducen `outline-none`, imágenes sin `alt` ni objetivos < 24 px.
3. **Componentes antes que copiar:** cualquier patrón repetido dos veces se convierte en primitiva de `components/ui/`.
4. **Gráficos con licencia:** toda imagen se descarga y se registra en `creditos_imagenes.md`.
5. **Demo al cierre:** cada sprint termina con revisión visual en los 3 formatos.

## 8. Trazación con el plan original

| Fase del plan | Sprint(s) | Puntos |
|---|---|---:|
| F0 · Cimientos | S12 | 13 |
| F1 · Navegación y layout | S13 | 13 |
| F2 · Pantallas críticas | S14 + S15 | 34 |
| F3 · Gráficos y pulido | S16 | 10 |

## 9. Relación con S11 y el release 1.0

- El rediseño **no depende** de las credenciales externas de S11-04; puede ejecutarse en paralelo.
- El release **`v1.0`** debe esperar a: S11-04 (credenciales y 6 pruebas), S11-06 (gobernanza aprobada), S11-07 (TOTP confirmado) y **S16** (cierre visual).
- Al finalizar S16 se propone el tag `v1.0-ui` y, cuando S11 cierre por completo, el tag `v1.0`.

---

**Documento de seguimiento:** `docs/UX_Rediseno_Ejecucion.md` se creará al iniciar S12 y se actualizará al cierre de cada sprint.
