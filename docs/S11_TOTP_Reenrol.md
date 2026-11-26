# S11-07 · Re-enrol de TOTP (pendiente de ejecución con el usuario)

**Estado actual en producción:** `GOTRUE_MFA_TOTP_ENROLL_ENABLED=true`,
`GOTRUE_MFA_TOTP_VERIFY_ENABLED=true`, contenedor `auth` healthy, **1 factor `totp`
en estado `verified`** y 1 usuario. No se puede saber desde la BD si ese factor
corresponde a la app autenticadora que tiene el propietario.

No se ejecutó el re-enrol porque invalida sesiones y requiere que el usuario
escanee un QR/ingrese un código. Procedimiento para la ventana de mantenimiento:

1. Avisar a los usuarios: las sesiones activas se invalidarán.
2. En Supabase Studio → Authentication → Users → factor MFA del usuario → **Delete**.
   Verificación: `select count(*) from auth.mfa_factors` → 0.
3. Iniciar sesión con el usuario real en `https://orion-web-0db515-62-72-8-25.sslip.io/login`.
4. Completar el enrol TOTP con la app autenticadora (QR + código de 6 dígitos).
5. Verificar en BD:
   ```sql
   select factor_type, status from auth.mfa_factors;
   -- esperado: totp | verified
   ```
6. Confirmar que una ruta protegida exige `aal2` y que el acceso funciona con el
   nuevo código. Registrar fecha y responsable en este documento.

Rollback: el factor anterior solo puede restaurarse si se conservó el secreto;
de lo contrario, repetir el enrol desde el paso 3.
