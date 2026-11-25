# ORIÓN · Publicación del Next.js en el VPS (S3-12)

Estado: **publicado y verificado**. La web pública está disponible en
`https://orion-web-0db515-62-72-8-25.sslip.io` (HTTPS con certificado
Let's Encrypt gestionado por Traefik). Studio de Supabase permanece en
`https://orionfinanceassets-supabase-0db515-62-72-8-25.sslip.io/project/default`
protegido con basic auth, sin cambios.

## 1. Artefacto publicado

- Imagen `orion-web:v2` construida en el VPS desde el `Dockerfile` del proyecto.
- `npm run verify`: lint + tipos + **42/42 pruebas** + build con **19 rutas** y Proxy.
- Contenedor `orion-web` en la red `dokploy-network`, con reinicio automático.
- Regla de Traefik: `Host(\`orion-web-0db515-62-72-8-25.sslip.io\`)`,
  entrypoint `websecure` y `certresolver=letsencrypt`.

## 2. secretos configurados en el VPS

| Variable | Uso | Situación |
|---|---|---|
| `CRON_SECRET` | protege `/api/integrations/dispatch` | **generado e inyectado** |
| `CRM_WEBHOOK_SECRET` | firma del webhook entrante | **generado e inyectado** |
| `SMTP_PASS` | INT-06 · correo de confirmación | configurada y verificada el 25/11/2026 (envío real `sent`) |
| `CRM_API_URL`, `CRM_API_TOKEN` | INT-02 · salida al CRM | pendiente: los entrega el área de CRM |

Sin credenciales reales los mensajes quedan en `app.notification_outbox`
con reintentos; **la inscripción nunca se pierde ni se expone**. `SMTP_PASS`
ya está configurada: prueba real marcada `sent` por el worker.

## 3. Worker programado

`scripts/entrypoint.sh` escribe el cron al arrancar el contenedor e inicia
`crond` antes de `npm start`. El trabajo se ejecuta cada 15 minutos:

```
*/15 * * * * wget -q -O /dev/null --header="Authorization: Bearer $CRON_SECRET" \
  http://localhost:3000/api/integrations/dispatch
```

El valor de `CRON_SECRET` se escribe literal en el crontab porque los trabajos
cron no heredan el entorno del contenedor.

Para reemplazar los secretos pendientes, actualizar `.env.local` en el VPS y:

```bash
docker rm -f orion-web
cd /ruta/orion-build/_Aplicacion_ORION
ENV_ARGS=$(grep -v '^#' .env.local | grep '=' | sed 's/^/-e /' | tr '\n' ' ')
docker run -d --name orion-web --restart unless-stopped --network dokploy-network $ENV_ARGS \
  -e NODE_ENV=production \
  -l traefik.enable=true \
  -l 'traefik.http.routers.orion-web.rule=Host(`orion-web-0db515-62-72-8-25.sslip.io`)' \
  -l traefik.http.routers.orion-web.entrypoints=websecure \
  -l traefik.http.routers.orion-web.tls.certresolver=letsencrypt \
  -l traefik.http.services.orion-web.loadbalancer.server.port=3000 \
  orion-web:v2
```

## 4. Verificación posterior

```bash
BASE=https://orion-web-0db515-62-72-8-25.sslip.io
curl -fsS $BASE/api/health
curl -fsS $BASE/robots.txt
curl -fsS $BASE/sitemap.xml

# El despacho de la cola solo responde con el secreto
curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" \
  $BASE/api/integrations/dispatch

# Webhook entrante del CRM (firma HMAC-SHA256 del cuerpo crudo)
FIRMA=$(printf '%s' '{"evento":"prueba"}' | openssl dgst -sha256 -hmac "$CRM_WEBHOOK_SECRET" -hex | awk '{print $NF}')
curl -fsS -X POST -H 'content-type: application/json' \
  -H "x-orion-signature: $FIRMA" -H 'x-crm-event: prueba' \
  -d '{"evento":"prueba"}' $BASE/api/crm/webhook
```

Resultado observado tras la publicación:

| Comprobación | Resultado |
|---|---|
| `GET /api/health` | 200 · `environment: production` |
| `GET /`, `/institucional`, `/educacion`, `/seminarios`, `/legal` | 200 |
| `GET /robots.txt`, `/sitemap.xml` | 200 · URLs con el dominio público |
| `GET /portal`, `/intranet`, `/extranet`, `/mfa` | 303 → `/login` |
| `POST /api/integrations/dispatch` sin secreto | 401 |
| `POST /api/crm/webhook` sin firma | 401 |
| `POST /api/seminarios` sin consentimiento | 400 `consent_required` |
| `POST /api/seminarios` válido | 200 `confirmed` |
| `POST /api/seminarios` duplicado | 409 `already_registered` |
| Worker con secreto real | 200 · 2 mensajes reintentados por credenciales ausentes |
| Studio en el dominio original | 401 (basic auth intacto) |

## 5. Consideración de red

El dominio `sslip.io` original sirve Supabase Studio detrás de basic auth;
se conservó para no romper la administración. La web pública usa un hostname
distinto sobre la misma IP. No se expone el puerto 54323 ni el panel de Studio
sin autenticación.
