# Contenido de la base de datos · fuentes validadas

Fecha de revisión: **26/11/2026**. Script aplicado: `scripts/contenido_fuentes_actualizadas.sql`.
Tablas alimentadas: `content.pages`, `content.events` y `content.assets`.

## Fuentes oficiales consultadas

| Tema | Fuente | URL | Uso en la app |
|---|---|---|---|
| Protección de datos personales | Congreso de la República · Ley N.° 29733 (03/07/2011) | `https://www.gob.pe/institucion/congreso-de-la-republica/normas-legales/243470-29733/` | Aviso legal, privacidad, derechos ARCO y conservación KYC |
| Libro de Reclamaciones | Indecopi · noticia del 25/11/2025 (plazo máximo de 15 días hábiles) | `https://consumidor.gob.pe/2025/11/25/tulibrodereclamaciones/` | Página legal de reclamaciones |
| Código del consumidor | Ley N.° 29571 (art. 150.°) · Indecopi | `https://consumidor.gob.pe/` | Obligatoriedad del Libro de Reclamaciones |
| Glosario económico | Banco Central de Reserva del Perú | `https://www.bcrp.gob.pe/publicaciones/glosario.html` | Contenido educativo (conceptos generales) |
| TEA / TCEA | Material educativo bancario y SBS (referencias públicas) | `https://www.bcrp.gob.pe/publicaciones/glosario.html` | Seminario «TEA, TCEA y comparación de créditos» |
| Orientación tributaria | SUNAT · PDT 0617 «Otras Retenciones» | `https://www2.sunat.gob.pe/pdt/pdtdown/independientes/independientes.htm` | Referencia-normativa en pagarés y retenciones |
| Educación al consumidor | Indecopi · portal del consumidor | `https://consumidor.gob.pe/` | Material de ahorro y prevención |

## Criterios de consistencia

1. **Sin oferta pública:** todo el contenido declara que el sitio es informativo y que no hay captación ni pagos en línea.
2. **Sin asesoría de inversión:** el material educativo no recomienda productos ni instruye sobre montos.
3. **Datos personales:** se invocan solo derechos y plazos generales de la Ley 29733; no se inventan correos ni direcciones.
4. **Reclamos:** se usa el plazo de 15 días hábiles publicado por Indecopi en 2025.
5. **Imágenes:** solo se usan tres fotos libres versionadas en `public/images/`, con créditos en `docs/evidencia/creditos_imagenes.md`.

## Verificación posterior

Tras aplicar el script se comprobó:
- `content.pages` = 6 filas, todas publicadas.
- `content.events` = 4 filas publicadas con fechas futuras y cupos > 0.
- `content.assets` = 3 filas publicadas con rutas existentes en `public/images/`.
- Las rutas públicas `/`, `/institucional`, `/educacion`, `/seminarios` y `/legal` devuelven HTTP 200.
- Se desplegó `orion-web:v16` (v15 y v14 conservados para rollback) con las
  tarjetas ilustradas en portada, biblioteca, intranet y extranet.
- `content.assets` = 11 imágenes libres registradas, todas con `alt` y en
  `public/images/`; créditos y licencias en `docs/evidencia/creditos_imagenes.md`.
- Se validaron las licencias de **Pexels** (`https://www.pexels.com/license/`)
  y **Unsplash** (`https://unsplash.com/license` y FAQ oficial), que permiten
  uso comercial sin atribución obligatoria.
- Se confirmó en el HTML público la presencia de `hero-orion.jpg`,
  `institucional-orion.jpg`, `educacion-orion.jpg`, `seminarios-orion.jpg`,
  `mercados-orion.jpg`, `ahorro-orion.jpg` y `glosario-orion.jpg`.
- Axe en `/` y `/educacion`: **0 violaciones**; 4 y 7 imágenes respectivamente,
  todas con texto alternativo.
