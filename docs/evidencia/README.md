# Evidencia versionada S0–S10

Copias locales de los entregables que antes vivían solo en `../_Documentos_Sistema/`.
Al estar dentro del repositorio, las referencias relativas sobreviven a un movimiento
del proyecto. Los originales se conservan en la carpeta externa.

## Informes de ejecución

| Archivo | Sprint |
|---|---|
| `Informe_de_Ejecucion_del_Sprint_3_v1_2.pdf` | S3 |
| `Informe_de_Ejecucion_del_Sprint_4.md` … `Informe_de_Ejecucion_del_Sprint_8.md` | S4–S8 |
| `Informe_de_Ejecucion_del_Sprint_10.md` | S10 |

S0, S1, S2 y S9 siguen disponibles en `../_Documentos_Sistema/`; no se referencian
desde este repositorio.

## Cierre y auditorías

- `Acta_de_Cierre_MVP_S0_S8.md`
- `Informe_de_Auditoria_S0_S8.md`
- `Informe_de_Auditoria_S0_S9.md`
- `Informe_de_Auditoria_S1_S8.md`

## Calidad S10

- `resultado_load_test_s10.json`: métricas del script `scripts/s10_load_test.mjs`
  (83 peticiones, 26 concurrentes, p95 973 ms, 0 errores, límite 3000 ms).
- `Tutorial_ORION_S10_Interactivo.html`: tutorial autocontenido (22 capítulos + quiz).
- `Tutorial_ORION_Narrado_Monica_S10.mp4`: versión narrada (7,5 MB).
- `Tutorial_ORION_S10_poster.png`: imagen de entrega.

**Edición S11 (actual):** `Tutorial_ORION_S11_Interactivo.html`,
`Tutorial_ORION_Narrado_Monica_S11.mp4` (9,0 MB, 25 capítulos / 4:56),
`Tutorial_ORION_S11_poster.png` y `tutorial_s11_capitulos.json`.
Detalle en `../S11_Tutorial_Interactivo.md`.

> Nota histórica: el informe de S10 indica `/api/health → S8` porque S9 estaba sin
> cerrar en ese momento. Tras la corrección de auditoría, `package.json` declara
> `0.10.0-sprint10` y `/api/health` responde `S10`.
