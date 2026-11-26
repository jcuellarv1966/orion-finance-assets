# S10 · Escenarios Gherkin y pruebas E2E/integración

Sprint 10 — calidad y seguridad. Alcance: **solo** Gherkin y pruebas E2E/integración.
Fuente de los escenarios: los casos de uso UC-01…UC-12 documentados en
`../_Documentos_Sistema/` (casos principales y alternos más relevantes, redacción en
español), con copias de los informes de ejecución en `evidencia/`. No se conserva
un archivo intermedio `uc_gherkin.txt`: los escenarios viven directamente en los
`*.feature` de este directorio.

No se añadieron dependencias. El runner usa únicamente TypeScript + Vitest (ya instalados).

## Inventario de features

Todos los archivos están en `tests/s10/gherkin/`. Cada escenario lleva tags `@UC-xx` y de
criticidad (`@critica`, `@alta`, `@media`). Los que requieren credenciales externas llevan
además `@pendiente-externo` y una línea `# Motivo: …` que se muestra en el nombre del test omitido.

| Archivo | UC | Casos Gherkin | Ejecutados | Omitidos | Reglas verificadas |
| --- | --- | ---: | ---: | ---: | --- |
| `UC-01_sso.feature` | Iniciar sesión con SSO | 8 | 6 | 2 | `destinoPorRol`, `safeNextPath`, guardia de sesión; OAuth/TOTP real omitido |
| `UC-02_seminarios.feature` | Registrarse a un seminario | 4 | 3 | 1 | `validarInscripcion`, `comoRegistroCrm`, consentimiento y waitlist; CRM/SMTP omitido |
| `UC-03_kyc_alta.feature` | Alta de expediente KYC | 3 | 3 | 0 | `validarAltaKyc`, `patrimonioSuficientePagare`, `esMimePermitido`, evento de notificación |
| `UC-04_kyc_aprobacion.feature` | Aprobar o rechazar KYC | 4 | 3 | 1 | `djVigente`, `mfaAction`, `validarRevisionKyc`; challenge TOTP real omitido |
| `UC-05_cartera.feature` | Consultar mi cartera | 2 | 2 | 0 | `distribuirPorInstrumento`, RLS por `client_id`, `rutaDeGuardia` |
| `UC-06_estados.feature` | Descargar estado de cuenta | 2 | 2 | 0 | `puedeDescargar`, `generarPdfEstadoDeCuenta`, auditoría con `correlation_id` |
| `UC-07_pagares.feature` | Consultar pagaré y retención | 5 | 5 | 0 | `calcularPagare`, `retencionPdt0617`, ausencia de operaciones de pago |
| `UC-08_firma.feature` | Firmar mandato digitalmente | 2 | 2 | 0 | `validarRegistroDocumento`, `agruparPorRuta`, doble validación y sello de tiempo |
| `UC-09_conciliacion.feature` | Conciliar posiciones SAB | 4 | 3 | 1 | `parsearCsvSab`, `esDiferenciaCritica`; descarga SAB con credenciales omitida |
| `UC-10_contenido.feature` | Publicar contenido institucional | 2 | 2 | 0 | `isInternalRole`, `mfaAction`, regla `published_at` y bloqueo de términos |
| `UC-11_soporte.feature` | Reportar una incidencia | 2 | 2 | 0 | `validarCrearTicket`, `etiquetaEstadoTicket`, ticket con correlation_id |
| `UC-12_vencimientos.feature` | Gestionar vencimiento de pagaré | 3 | 2 | 1 | `calcularPagare`, aviso a 15 días, idempotencia; ERP/SUNAT reales omitidos |

**Total Gherkin: 12 features, 41 casos — 35 ejecutados y 6 omitidos.**
Los casos incluyen dos `Esquema del escenario` con `Ejemplos`: carril por rol (5 filas) y
retención PDT 0617 (3 filas).

## Runner ligero

- `tests/s10/gherkin/parser.ts`: parser mínimo en español (`Característica`, `Escenario`,
  `Esquema del escenario` + `Ejemplos`, `Dado/Cuando/Entonces/Y/Pero`, tablas y Doc Strings).
  Sustituye los `<marcador>` de los ejemplos antes de ejecutar cada caso.
- `tests/s10/gherkin/steps.ts`: definiciones de pasos con expresiones regulares. Cada paso
  invoca una API real de `lib/domain/*.ts`, `lib/integrations/*.ts`, `lib/auth/*.ts` o
  `lib/reports/pdf.ts`. Un paso sin definir falla con mensaje explícito (no se omite).
  Los pasos de credenciales externas lanzan un error explícito si alguien los ejecuta.
- `tests/s10/gherkin/gherkin.test.ts`: integración con Vitest. Un `it()` por caso y
  `it.skip()` con el motivo para `@pendiente-externo`; incluye una prueba de inventario.

## Pruebas E2E / flujo

Ubicadas en `tests/s10/e2e/` (10 pruebas). Usan un réplica en memoria de las políticas RLS
ya implementadas (`tests/s10/helpers/rls.ts`), construida sobre `isInternalRole` de
`lib/auth/redirect.ts` y los claims `app_role`/`client_id`/`client_ids` del custom access
token hook. **No sustituye a la base de datos**: verifica que las reglas de dominio respetan
el mismo aislamiento que las políticas SQL.

| Archivo | Pruebas | Flujo cubierto |
| --- | ---: | --- |
| `kyc.e2e.test.ts` | 3 | Alta → revisión con aal2/GAFI/OFAC → cliente activo; aprobador distinto; sin acceso cruzado entre expedientes; auditoría solo para roles internos |
| `pagare.e2e.test.ts` | 3 | Cálculo y retención PDT 0617; sin pago en línea; pagarés aislados por `subscriber_id`; aviso a 15 días con `correlation_id` e idempotencia |
| `reporte.e2e.test.ts` | 4 | Cierre aprobado → PDF con marca de agua → auditoría; cierres/posiciones aislados por `client_id`; conciliación con diferencias bloquea reportería; contenido público solo publicado |

"Sin acceso cruzado" se comprueba en los tres flujos: un cliente ve únicamente sus propias
filas, el otro cliente ve solo las suyas, los roles internos ven el conjunto y no pueden
atravesar la frontera de `client_id` los clientes.

## Escenarios omitidos por credenciales externas

| Escenario | Motivo |
| --- | --- |
| UC-01 · Acceso correcto del personal | Consentimiento Google Workspace OAuth real + challenge TOTP real |
| UC-01 · Intento fallido | Cuenta real no aprovisionada en Supabase Auth + Google OAuth |
| UC-02 · Inscripción correcta | `CRM_API_URL`/`CRM_API_TOKEN` y `SMTP_PASS` reales |
| UC-04 · Aprobación con challenge TOTP real | Secreto TOTP real inscrito y challenge de Supabase MFA |
| UC-09 · Descarga automática del extracto SAB | `SAB_HOST`/`SAB_USER`/`SAB_PASSWORD` o `SAB_API_URL`/`SAB_API_TOKEN` en el VPS |
| UC-12 · Asiento ERP y comprobante SUNAT | `ERP_API_URL`/`ERP_API_TOKEN` y `SUNAT_API_URL`/`SUNAT_API_TOKEN`/`SUNAT_RUC` |

Ninguno de estos casos simula éxito: están `it.skip` y el motivo aparece en el nombre del
test y en el archivo `.feature`. No se escriben credenciales en ningún archivo.

## Cómo ejecutarlos

```bash
# Solo Sprint 10 (features + E2E + las pruebas S10 ya existentes)
npm run test:s10

# Suite completa del proyecto
npm test
```

### Resultados verificados

- `npm run test:s10`: **6 archivos, 75 pruebas pasadas, 6 omitidas** (81 en total).
  De esas, 42 pertenecen a `gherkin.test.ts` (1 de inventario + 41 casos: 35 ejecutados,
  6 omitidos) y 10 a los E2E; el resto son pruebas S10 preexistentes de accesibilidad y reglas.
- `npm test`: **28 archivos, 169 pruebas pasadas, 6 omitidas** (175 en total).
- `npx tsc --noEmit`: sin errores.
