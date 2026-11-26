# Acta de cierre del MVP — ORIÓN (Sprints 00 al 08)

**Fecha:** 25 de noviembre de 2026
**Alcance cerrado:** S0, S1, S2, S3, S4, S5, S6, S7 y S8
**Entregable declarado:** Cierre del MVP (UC-01 a UC-12, P-01 a P-10)
**Código fuente:** `_Aplicacion_ORION`
**Informe de soporte:** `Informe_de_Auditoria_S0_S8.md`

## 1. Decisión de cierre

Se da **por cerrado el MVP** conformado por los sprints S0 a S8. El backlog planificado está ejecutado y desplegado, y la evidencia técnica reproducida en la auditoría coincide con los informes de ejecución. No quedan historias, pantallas, migraciones ni reglas de negocio pendientes dentro de este alcance.

## 2. Criterios de aceptación verificados

| Criterio | Evidencia |
|---|---|
| Infraestructura y pipeline verdes (S0) | Docker Compose, Kong, nginx, CI/CD y despliegue HTTPS en Hostinger/Dokploy |
| Identidad y SSO con MFA (S1) | Google OAuth + PKCE, callback, guardas `aal2`, hook `app_role`, MFA TOTP verificado en VPS |
| Modelo de datos seguro (S2) | 13 tablas de negocio + `audit_log`, 10 policies RLS, 5 vistas `security_invoker`, retención PDT 0617, pgTAP 24/24 |
| Web pública operativa (S3) | 6 rutas públicas, UC-02 atómico, SMTP real verificado, robots/sitemap, publicación con HTTPS |
| Intranet base (S4) | Panel, operaciones, gestor documental versionado con bucket privado, RACI e inventario, pgTAP 10/10 |
| KYC y cumplimiento (S5) | `submit_kyc`/`review_kyc`, GAFI/OFAC, `aal2`, aprobador distinto, DJ vigente reforzada en BD, pgTAP 10/10 |
| PMS y conciliación (S6) | `sab_extract`, importación CSV idempotente, TWR compuesto, snapshot 07:50, pgTAP 9/9 |
| Extranet cliente (S7) | Cartera, estados PDF con marca de agua, documentos, RLS por `client_id`, pgTAP 8/8 |
| Firma, pagarés y soporte (S8) | Pagarés con retención, firma de mandato, tickets, tesorería, pgTAP 7/7 |
| Calidad del pipeline | `npm run verify`: lint 0 errores/0 advertencias, 80/80 pruebas, build en verde |
| Producción | `orion-web:v9`, `/api/health` → `sprint: S8`, `environment: production` |

## 3. Exclusiones del cierre

Quedan **fuera del MVP** y, por tanto, no son objeto de esta acta:

- S9 completo: CRM (`CRM_API_URL`/`CRM_API_TOKEN` y registro del webhook), SUNAT y ERP. INT-05 (SAB) está implementado y desplegado, pero sin credenciales `SAB_*`. El Sprint 9 tiene avances parciales (adaptadores ERP/SUNAT, gobernanza P-11, migración `0021` e imagen `v11`) documentados en `Informe_de_Ejecucion_del_Sprint_9.md`, pero no está cerrado.
- S10 (calidad y seguridad: OWASP 2025, Gherkin, WCAG 2.2, pruebas de carga) y S11 (hardening, respaldos, DR y release 1.0).
- Acciones externas del propietario: rotación del Google Client Secret y re-enrolamiento TOTP.
- El valor `sprint` de `/api/health` permanece en `S8` hasta completar S9.

## 4. Seguimiento inmediato

| Acción | Responsable | Estado |
|---|---|---|
| Aplicar migración `0020` y pgTAP S5 (10 pruebas) en el VPS con `scripts/auditoria_s0_s8_full.sql` | Operaciones/DevOps, según `docs/Auditoria_S0_S8_Despliegue.md` | **Aplicada y verificada el 25/11/2026**: pgTAP 10/10, trigger `kyc_dj_vigente` presente, 0 filas de prueba |
| Incorporar las correcciones de código (parser CSV y limpieza de lint) a la imagen `orion-web:v10` en el ciclo de S9 | Tech Lead | Planificado |
| Abrir S9 con CRM y SAB | Producto/CRM | Planificado |

## 5. Firma y conformidad

| Rol | Nombre | Fecha | Conformidad |
|---|---|---|---|
| Tech Lead / Fullstack | ____________________ | ______ | ☐ |
| Backend / Datos | ____________________ | ______ | ☐ |
| QA | ____________________ | ______ | ☐ |
| Oficial de Cumplimiento | ____________________ | ______ | ☐ |

## 6. Registro del despliegue de `0020` (25/11/2026)

| Paso | Resultado |
|---|---|
| Estado previo en el VPS | Trigger y función ausentes (`0\|0`) |
| `CREATE FUNCTION` / `CREATE TRIGGER` / `COMMENT` | Correctos (el `DROP TRIGGER` previo avisó que no existía) |
| pgTAP S5 | `plan 1..10`, `ok 1` a `ok 10`, **0 `not ok`** |
| Trigger en producción | `kyc_dj_vigente` presente en `app.kyc_records` |
| Datos de prueba | `app.clients` con código `AUD-DJ-VIG`: **0 filas** (rollback del bloque pgTAP) |
| `/api/health` | `sprint: S8`, `environment: production` |
| `/` y `/intranet` | HTTP 200 y 303 respectivamente |
| Imagen en producción | `orion-web:v10` |

---
*Fin del acta · MVP ORIÓN S0–S8 · 25 de noviembre de 2026*
