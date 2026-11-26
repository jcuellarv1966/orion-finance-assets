# Política de contraseñas y secretos · ORIÓN (BORRADOR)

> Estado: **borrador S11-06** · Pendiente de aprobación por el Oficial de Cumplimiento.

## Usuarios finales

- Mínimo 12 caracteres, con letras, números y símbolo; sin reutilización en 12 cambios.
- MFA TOTP obligatorio para roles internos (`aal2` en `lib/auth/guards.ts`).
- Bloqueo temporal tras 5 intentos fallidos; recuperación por correo verificado.

## Secretos de infraestructura

- Ningún secreto en el repositorio; solo `.env.local` del VPS con permisos 600.
- Rotación programada: `POSTGRES_PASSWORD`, `CRON_SECRET`, `CRM_WEBHOOK_SECRET` y JWT cada 90 días.
- La clave de backup cifrado vive en `/root/.orion_backup_pass` (chmod 600).
- Si una credencial aparece en un canal de chat o repositorio, se considera comprometida: rotar de inmediato y documentar el incidente.

## Nota operativa pendiente

La contraseña `root` del VPS fue compartida en texto plano durante la ejecución de S11;
se recomienda **rotarla en la próxima ventana de mantenimiento** y migrar a autenticación
por clave SSH (la clave actual fue rechazada por el servidor).
