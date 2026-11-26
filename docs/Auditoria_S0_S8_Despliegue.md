# ORIÓN · Despliegue de cierre del MVP (auditoría S0–S8)

**Fecha:** 25 de noviembre de 2026
**Cambio a aplicar:** migración `0020_s5_dj_vigencia.sql` + pgTAP S5 ampliado (10 pruebas)
**Artefacto:** `scripts/auditoria_s0_s8_full.sql` (migración + pgTAP en un solo archivo, sin datos residuales)
**Estado:** aplicado y verificado en Postgres local y en el **VPS el 25/11/2026** (pgTAP 10/10, trigger activo, 0 filas de prueba; health `S8`, `/` 200, `/intranet` 303). Registro de evidencia en `../_Documentos_Sistema/Acta_de_Cierre_MVP_S0_S8.md` §6.

## 1. Requisito de acceso

Se necesita uno de estos dos accesos (no disponibles en el entorno de auditoría):

- SSH con clave al VPS `root@62.72.8.25`, o
- credenciales de basic auth de Supabase Studio (`https://orionfinanceassets-supabase-0db515-62-72-8-25.sslip.io/project/default`) para usar el editor SQL pg-meta.

## 2. Opción A · SSH + contenedor `db` (recomendada)

```bash
scp scripts/auditoria_s0_s8_full.sql root@62.72.8.25:/tmp/
ssh root@62.72.8.25
docker ps --format '{{.Names}}'            # identificar el contenedor db
docker cp /tmp/auditoria_s0_s8_full.sql <contenedor-db>:/tmp/auditoria.sql
docker exec -i <contenedor-db> psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f /tmp/auditoria.sql
```

Salida esperada del bloque pgTAP: `ok 1 ... ok 10`, `1..10`, sin `not ok`.

## 3. Opción B · Supabase Studio (pg-meta)

1. Abrir el Studio y autenticarse con basic auth.
2. Pegar el contenido de `scripts/auditoria_s0_s8_full.sql` en el editor SQL.
3. Ejecutar; confirmar 10 pruebas pgTAP en verde y ningún error.

## 4. Verificación posterior

```sql
-- 1 · función y trigger presentes
select p.proname, t.tgname
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
left join pg_trigger t on t.tgfoid = p.oid and not t.tgisinternal
where n.nspname = 'app' and p.proname = 'verificar_dj_vigente_kyc';
-- esperado: 1 fila con tgname = kyc_dj_vigente

-- 2 · aprobación con DJ vencida sigue bloqueada por la RPC
-- app.review_kyc debe devolver {"ok":false,"error":"stale_dj"}

-- 3 · sin datos de prueba residuales
select count(*) from app.clients where code = 'AUD-DJ-VIG';  -- 0
```

```bash
BASE=https://orion-web-0db515-62-72-8-25.sslip.io
curl -fsS $BASE/api/health        # sprint: S8 · environment: production
curl -fsS -o /dev/null -w '%{http_code}\n' $BASE/   # 200
```

## 5. Nota sobre el código de la aplicación

El despliegue de `0020` es **solo de base de datos**. Las otras correcciones de la auditoría (parser CSV RFC 4180 en `lib/domain/sab.ts`, limpieza de lint y documentación) viven en el repositorio y no cambian el comportamiento de las rutas ya publicadas; se incorporarán a la imagen `orion-web` en el próximo ciclo de build (`v10`) junto con el cierre de S9. No es necesario recrear el contenedor para aplicar `0020`.

## 6. Rollback

Si fuera necesario revertir solo el refuerzo (no hay cambios de datos):

```sql
drop trigger if exists kyc_dj_vigente on app.kyc_records;
drop function if exists app.verificar_dj_vigente_kyc();
```

La regla de 30 días sigue vigente en `app.review_kyc`, por lo que el rollback no reabre el flujo KYC.
