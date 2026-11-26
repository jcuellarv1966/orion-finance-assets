# Despliegue del frontend en Dokploy

**Fecha:** 26/11/2026 · **Estado:** activo y verificado.

## Datos de la aplicación

| Campo | Valor |
|---|---|
| Proyecto | `orion-finance-assets` (`efnZArGaQNHNwcOXfAPvB`) |
| Entorno | `production` (`s6c80P4iBzkpnHiesE1wA`) |
| Servicio | **ORION Web Frontend** (`orion-web-dokploy-130poi`) |
| applicationId | `7P-KMf_yHoBEi5bVNBHmo` |
| Proveedor | Docker (imagen local) |
| Imagen | `localhost:5000/orion-web:v17` |
| Contenedor Dokploy | `orion-web-dokploy-130poi.1.*` (Up) |
| Dominio | `https://orion-frontend-0db515-62-72-8-25.sslip.io` |
| HTTPS | **Sí** · Let's Encrypt (válido hasta 24/02/2027); HTTP redirige a HTTPS |
| Webhook de deploy | `http://62.72.8.25:3000/api/deploy/d4goSN-pU9T2TL9p4IJ2w` |

## Pasos realizados

1. Se creó la aplicación **Application** dentro del proyecto/environment indicados.
2. Se configuró el proveedor **Docker** con la imagen `orion-web:v16`.
3. El primer despliegue falló porque Dokploy intentó hacer `pull` desde un registry remoto.
4. Se creó el registry local `orion-registry` (`127.0.0.1:5000`) y se publicó
   la imagen como `localhost:5000/orion-web:v16`.
5. Se actualizó la imagen en Dokploy, se añadió el dominio con **Container Port 3000**
   y se inyectaron las 41 variables de entorno del contenedor anterior, incluido
   `ORION_ENV=production`.
6. Redeploy completado: **Done**.

## Verificación

- `GET https://orion-frontend-0db515-62-72-8-25.sslip.io/` → **200**; HTTP → 301 a HTTPS.
- `GET https://orion-web-0db515-62-72-8-25.sslip.io/` → **200** (contenedor standalone).
- `GET /api/health` → `{"status":"ok","service":"orion-plataforma","sprint":"S10","environment":"production"}`.
- Contenedores Dokploy y standalone activos con imagen `orion-web:v17`.

### Incidente resuelto: PKCE en el login

Al abrir el login por el dominio HTTP de Dokploy, `window.isSecureContext` era
`false` y `crypto.subtle` no existía, por lo que el botón de Google mostraba el
mensaje «Abre esta página en http://localhost:3000/login…».

Solución aplicada:
1. Se habilitó **HTTPS** en el dominio de Dokploy; Traefik emitió certificado de
   Let's Encrypt y HTTP ahora redirige a HTTPS.
2. Se actualizó el mensaje de error para indicar correctamente que se requiere
   **HTTPS o localhost** (`app/(auth)/login/login-form.tsx`).
3. Se publicó `orion-web:v17` en el registry local y se redeployaron ambas
   instancias. Verificado: `secure=true`, `crypto.subtle=true` y sin alertas al
   pulsar «Ingresar con Google» en los tres dominios.

## Notas operativas

- Para actualizar el frontend: construir la nueva imagen en el VPS, hacer
  `docker tag <tag> localhost:5000/orion-web:<tag>` y `docker push ...`, cambiar
  el campo *Docker Image* en Dokploy y pulsar **Deploy**.
- El contenedor anterior `orion-web` (standalone, imagen `orion-web:v16`) sigue
  disponible en el puerto 443 con el dominio original `orion-web-0db...sslip.io`.
- Se restableció la contraseña del usuario administrador de Dokploy mediante el
  script oficial `dist/reset-password.mjs`; la nueva credencial se entregó fuera
  de este repositorio por seguridad.
- La contraseña `root` del VPS continúa sin rotar, según decisión del propietario.
