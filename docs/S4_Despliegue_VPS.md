# ORIÓN · Despliegue del Sprint 4 en el VPS

## 1. Estado

- **Storage:** bucket privado `orion-documents` **creado vía Storage API** en el
  gateway del VPS (`POST /storage/v1/bucket`). Límite 50 MB, tipos PDF, PNG,
  JPEG, TXT, DOC y DOCX. La carga y descarga se hacen desde Route Handlers con
  clave de servicio y enlaces firmados de 1 hora; no se exponen URLs públicas.
  Prueba integral realizada: subida → enlace firmado → descarga → limpieza,
  `HTTP 200` en los cuatro pasos.
- **Imagen `orion-web:v3`:** construida en el VPS desde el código S4 y desplegada el 25/11/2026 con el mismo entorno, red `dokploy-network` y labels de Traefik que `v2`. `/api/health` → `sprint: S4`.
- **Migración `0013`:** **aplicada y verificada en el VPS el 25/11/2026** mediante
  SSH + `docker exec -i <contenedor-db> psql`. Antes: `42703 · column
  documents.approved does not exist`. Después: `HTTP 200 []` en la misma
  consulta REST. `supabase/tests/s4.sql` (pgTAP) devolvió **10 ok / 0 not ok**.

## 2. Aplicar la migración

Archivo listo: `scripts/sprint4_full_sql.sql` (contiene `0013_s4_intranet.sql`).

### Opción A · Supabase Studio (recomendada)

1. Abrir `https://orionfinanceassets-supabase-0db515-62-72-8-25.sslip.io/project/default`
   y autenticarse con basic auth.
2. Abrir el editor SQL (pg-meta) y pegar el contenido de `scripts/sprint4_full_sql.sql`.
3. Ejecutar y confirmar que no hay errores.

### Opción B · terminal del contenedor `db` en el VPS

```bash
scp scripts/sprint4_full_sql.sql root@62.72.8.25:/tmp/
ssh root@62.72.8.25
docker cp /tmp/sprint4_full_sql.sql <contenedor-db>:/tmp/s4.sql
docker exec -i <contenedor-db> psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f /tmp/s4.sql
```

## 3. Verificación posterior (ya ejecutada)

```sql
-- Debe devolver 1
select count(*) from pg_policies
where schemaname = 'app' and tablename = 'profiles'
  and policyname = 'profiles_read_self_or_internal';

-- Deben devolver 3 filas
select column_name from information_schema.columns
where table_schema = 'app' and table_name = 'documents'
  and column_name in ('approved', 'approved_by', 'approved_at');
```

Con pgTAP instalado por `0008`:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f supabase/tests/s4.sql   # plan 10
```

Desde la Mac, comprobación remota de solo lectura (el mismo JWT de servicio):

```bash
curl -sS -H "apikey: $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" \
  -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
  -H "Accept-Profile: app" \
  "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/documents?select=approved&limit=1"
```

Resultado observado: antes `42703`, después **200 con `[]`** (tabla vacía).
La RPC `app.register_document` también responde `200` con
`{"ok":false,"error":"unauthenticated"}` cuando se invoca sin usuario (usa
`Content-Profile: app`; el cliente SSR de la app ya lo hace).

## 4. Publicación de la imagen v3

```bash
# En el VPS, con el código S4 descomprimido en /tmp/orion-s4-build/_Aplicacion_ORION
docker build -t orion-web:v3 .
ENV_ARGS=$(docker inspect orion-web --format '{{range .Config.Env}}{{println .}}{{end}}' | sed 's/^/-e /' | tr '\n' ' ')
docker rm -f orion-web
docker run -d --name orion-web --restart unless-stopped --network dokploy-network $ENV_ARGS \
  -e NODE_ENV=production \
  -l traefik.enable=true \
  -l 'traefik.http.routers.orion-web.rule=Host(`orion-web-0db515-62-72-8-25.sslip.io`)' \
  -l traefik.http.routers.orion-web.entrypoints=websecure \
  -l traefik.http.routers.orion-web.tls.certresolver=letsencrypt \
  -l traefik.http.services.orion-web.loadbalancer.server.port=3000 \
  orion-web:v3
```

Verificación posterior: `/api/health` → `sprint: "S4"`; `/`, `/institucional`,
`/educacion`, `/seminarios`, `/legal`, `/robots.txt` y `/sitemap.xml` → 200;
`/intranet`, `/intranet/operaciones` y `/intranet/documentos` → 303 a `/login`
sin sesión; las APIs internas → 401 sin sesión.

## 5. Nota sobre credenciales

Este stack rechaza la clave `sb_secret_*` en PostgREST/Storage (401 o permisos
de `anon`); acepta el JWT `SERVICE_ROLE_KEY`. `lib/supabase/admin.ts` ya prefiere
ese JWT. La clave de servicio nunca debe llevar prefijo `NEXT_PUBLIC_`.
