-- ORIÓN · Sprint 10 · revisión de seguridad (solo lectura).
-- Ejecutar: psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f scripts/s10_security_review.sql
\echo === 1. TABLAS EXPUESTAS Y RLS ===
select n.nspname as esquema,
       c.relname as tabla,
       c.relrowsecurity as rls,
       c.relforcerowsecurity as force_rls,
       (select count(*) from pg_policies p
         where p.schemaname = n.nspname and p.tablename = c.relname) as politicas
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname in ('content', 'app', 'audit') and c.relkind = 'r'
order by 1, 2;

\echo === 2. GRANTS A ANON / AUTHENTICATED ===
select table_schema as esquema,
       table_name as tabla,
       grantee,
       string_agg(privilege_type, ',' order by privilege_type) as privilegios
from information_schema.role_table_grants
where grantee in ('anon', 'authenticated')
  and table_schema in ('content', 'app', 'audit')
group by 1, 2, 3
order by 1, 2, 3;

\echo === 3. FUNCIONES SECURITY DEFINER (deben fijar search_path) ===
select n.nspname as esquema,
       p.proname as funcion,
       coalesce(p.proconfig::text, '(sin proconfig)') as proconfig
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('app', 'private', 'public') and p.prosecdef
order by 1, 2;

\echo === 4. POLITICAS RLS POR TABLA ===
select schemaname as esquema, tablename as tabla, policyname, cmd, permissive
from pg_policies
where schemaname in ('content', 'app', 'audit')
order by 1, 2, 3;
