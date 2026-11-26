# ORIÓN · Revisión OWASP Top 10 2025 (Sprint 10)

**Fecha:** 26 de noviembre de 2026
**Alcance:** producción (VPS Hostinger/Dokploy) y repositorio `_Aplicacion_ORION`
**Fuente:** inspección HTTP, SSH de solo lectura, `npm audit`, escaneo de secretos y revisión de configuración

## 1. Resultado por riesgo OWASP

| Riesgo (OWASP 2025) | Control verificado | Estado |
|---|---|---|
| Broken Access Control | RLS en 20/20 tablas; RBAC por `app_metadata`; 48 referencias a `aal2` en guardas de rutas y APIs; revisión detallada en `S10_RLS_Review.md` | Conforme |
| Cryptographic Failures | TLS 1.3 con Let's Encrypt (válido hasta 22/02/2027), HSTS `max-age=31536000; includeSubDomains`; sin secretos en código (escaneo negativo) | Conforme |
| Injection | Acceso a datos vía SDK de Supabase/PostgREST; sin SQL dinámico construido en el cliente | Conforme |
| Insecure Design | Compuertas de cumplimiento en código: KYC con GAFI/OFAC y DJ vigente, aprobador distinto, retención PDT 0617 y sin botón de pago | Conforme |
| Security Misconfiguration | Cabeceras `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` y HSTS confirmadas en producción. **CSP con nonce por petición** (`script-src 'self' 'nonce-…' 'strict-dynamic'`; sin `unsafe-inline` ni `unsafe-eval` en producción) y **Permissions-Policy**, emitidas en `proxy.ts`. Imagen `orion-web:v14` (26/11/2026; `v13` conservada para rollback) | Conforme |
| Vulnerable Components | `npm audit --omit=dev`: **0 vulnerabilidades**. Auditoría completa: **0 hallazgos** tras actualizar `vitest` a `5.1.2` y regenerar el lockfile (26/11/2026) | Conforme |
| Identification & Auth Failures | Google OAuth habilitado; 1 factor TOTP verificado en `auth.mfa_factors`; guardas `aal2` activas. Las variables `GOTRUE_MFA_TOTP_ENROLL/VERIFY_ENABLED` no aparecen explícitamente en el contenedor `auth` (depende del defaults de GoTrue v2.189) | Conforme con observación |
| Software & Data Integrity | 6 commits en Git, hitos etiquetados (`s0-s8`, `s9`, `s10`, `s10-auditoria`); CI con lint, tipos, pruebas y build, ahora con los **111 pgTAP**; migraciones versionadas 0000–0021; sin tabla de control de migraciones en el VPS (S11-05) | Parcial (deuda de trazabilidad) |
| Logging & Monitoring Failures | `audit.audit_log` con RLS de solo lectura interna; eventos `erp.enqueue`/`sunat.enqueue` con `correlation_id`; crons de dispatch/reconciliación/SAB. Sin alertas centralizadas | Parcial (S11) |

## 2. Cabeceras observadas en producción

`x-content-type-options: nosniff` · `x-frame-options: DENY` · `referrer-policy: strict-origin-when-cross-origin` · `strict-transport-security: max-age=31536000; includeSubDomains`.

En la imagen `v13` se verificaron también `content-security-policy` y `permissions-policy`. `x-powered-by: Next.js` sigue presente en la respuesta pública a pesar de `poweredByHeader: false` (la cabecera la añade el reverse proxy Traefik); no es un riesgo funcional, pero queda registrado.

## 3. Checklist del protocolo de seguridad

| Verificación | Estado |
|---|---|
| TLS/HSTS activo | A conformar → **verificado** |
| RLS y grants revisados en todas las tablas expuestas | A conformar → **verificado** |
| MFA habilitado para todos los roles internos | A conformar → factor verificado y guardas activas; faltan las dos variables explícitas en el contenedor `auth` |
| Inventario de datos personales y bases registradas | Pendiente (Oficial de Cumplimiento) |
| Aviso de privacidad y mecanismo ARCO publicados | Pendiente (Oficial de Cumplimiento) |
| Procedimiento de incidentes y 72 h GDPR | Pendiente (Oficial de Cumplimiento) |
| Política de contraseñas documentada y aplicada | Pendiente |
| Respaldos cifrados y prueba de restauración | Pendiente (S11) |
| Escaneo mensual de dependencias | Ejecutado en esta auditoría; recomendable programarlo |

## 4. Conclusión

No se encontraron vulnerabilidades críticas en producción ni secretos en el código. Los puntos abiertos son de gobernanza (inventario, aviso ARCO, incidentes, política de contraseñas), monitorización (S11) y dos mejoras técnicas menores: publicar las cabeceras nuevas y fijar explícitamente las variables MFA en el stack de Supabase.
