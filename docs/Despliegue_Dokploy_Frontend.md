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
| Imagen | `localhost:5000/orion-web:v25` |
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
- Contenedores Dokploy y standalone activos con imagen `orion-web:v19`.

### Incidente resuelto: redirect post-login a `localhost`

Tras el login, `/auth/callback` redirigía a `https://localhost:3000/extranet`,
causando `ERR_SSL_PROTOCOL_ERROR`. Causa: los Route Handlers construían la URL
con `request.url`, que detrás de Traefik queda como `localhost:3000`, y
`NEXT_PUBLIC_APP_URL` estaba congelado en el build desde `.env.local`
(`http://127.0.0.1:3000`).

Corrección:
- Nuevo helper `lib/url.ts` con `APP_BASE_URL` (variable **solo de servidor**,
  NO se inlina en el build) y fallback a `x-forwarded-host`.
- `app/auth/callback/route.ts` y `app/auth/logout/route.ts` usan `urlPublica()`.
- `.dockerignore` excluye `.env.local` para no hornear configuración local.
- `APP_BASE_URL` configurado en runtime: `https://orion-web-...` en el
  contenedor standalone y `https://orion-frontend-...` en la app Dokploy.

Verificado: `GET /auth/callback?code=bad&next=/extranet` devuelve 303 a
`https://orion-web-.../login?error=...` y
`https://orion-frontend-.../login?error=...` respectivamente, sin localhost.

### Nota sobre errores de TOTP

Se reportó «No se pudo verificar el código» al ingresar un TOTP. Los logs de
Supabase Auth mostraban en ese intervalo verificaciones con **status 200** y
`login_method=mfa`, sin fallos de `verify`, y el reloj del VPS está sincronizado
por NTP. Por ello se trata de un error transitorio del cliente o de un código
fuera de ventana.

En `mfa-challenge.tsx` se añadió el **detalle del error** (mensaje real) y se
limpia el campo para obligar a ingresar un código nuevo. Si vuelve a ocurrir,
el mensaje mostrará la causa exacta y permitirá reportarla.

Con ese detalle se identificó la causa real: «Faltan
NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY». Al haber
excluido `.env.local` del contexto de build con `.dockerignore`, Next.js dejó
de inlinear esas variables públicas en el bundle del navegador, de modo que
`readPublicEnv()` fallaba al crear el cliente Supabase en el paso MFA.

Corrección: se restauró `.env.local` en el build (solo las variables
`NEXT_PUBLIC_*` se inlinan al cliente; la base de redirecciones ya usa
`APP_BASE_URL`, que no se inlina). Se publicó **`orion-web:v21`** y se
redeployaron ambas instancias. Verificado: al pulsar «Ingresar con Google» en
ambos dominios, el navegador es redirigido a `accounts.google.com` sin
mensajes de error.

### Nota: biblioteca educativa y CSP

La página `/educacion` era prerenderizada, por lo que sus scripts no recibían
el nonce por petición y la CSP los bloqueaba (quedaba el skeleton de carga).
Se marcó `export const dynamic = "force-dynamic"` en esa página para que el
nonce se aplique en servidor. Además, la biblioteca pasó de 6 a **18 tarjetas**
y cada tarjeta abre un `Modal` accesible con detalle, puntos clave y fuente.
Verificado en producción: 18 tarjetas, modal funcional, axe 0 y 0 errores de
consola.

### Hover suave en tarjetas

Se añadió la clase `.tarjeta-suave` en `app/globals.css` (fuera de `@layer`
para no ser sobrescrita por utilidades Tailwind) y se aplicó al componente
`Card` y a los contenedores de tarjetas de las páginas. Efecto: elevación de
3 px, sombra elevada y transición de 280 ms con `cubic-bezier`, desactivada
automáticamente por `prefers-reduced-motion`.

Verificado en producción: `/` 4 tarjetas, `/educacion` 18 y `/login` 1; en
todas, `transitionDuration = 0.28s` y `transform = translateY(-3px)` al hacer
hover.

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

### Incidente resuelto: el login volvía al gateway de Supabase

Después de autenticarse con Google, el navegador caía en el dominio de Supabase
(gateway/base de datos) en lugar del frontend. Causa: `GOTRUE_URI_ALLOW_LIST`
solo incluía `https://orionfinanceassets-supabase-...sslip.io/**` y
`http://localhost:3000/**`, por lo que GoTrue rechazaba el `redirect_to` del
frontend y usaba `GOTRUE_SITE_URL`.

Corrección aplicada en el compose del stack Supabase del VPS:

```
GOTRUE_URI_ALLOW_LIST:
  https://orionfinanceassets-supabase-0db515-62-72-8-25.sslip.io/**,
  http://localhost:3000/**,
  https://orion-web-0db515-62-72-8-25.sslip.io/**,
  https://orion-frontend-0db515-62-72-8-25.sslip.io/**
```

Tras recrear el contenedor `auth`, la llamada a
`/auth/v1/authorize?provider=google&redirect_to=<frontend>/auth/callback`
devuelve **302 a Google** con el `redirect_to` del frontend preservado, en lugar
de rechazarlo. Este valor también quedó documentado en `.env.example`
(`ADDITIONAL_REDIRECT_URLS`).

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
