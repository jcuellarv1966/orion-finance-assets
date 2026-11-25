-- ORIÓN · Sprint 0 + Sprint 1 · bloque único para aplicar en el VPS

-- ======================================================================
-- ARCHIVO: supabase/migrations/0000_roles.sql
-- ======================================================================

-- Sprint 0 · Roles base. En Supabase autoalojado estos roles ya existen;
-- los bloques DO los crean solo cuando se aplica la migración a Postgres vanilla.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls;
  end if;
end
$$;

grant anon to authenticated;

-- ======================================================================
-- ARCHIVO: supabase/migrations/0001_base_schemas.sql
-- ======================================================================

-- Sprint 0 · Esquemas base y saneamiento de permisos.
create schema if not exists content;      -- web pública
create schema if not exists app;          -- operación y clientes
create schema if not exists audit;        -- traza inmutable
create schema if not exists private;      -- funciones de apoyo a RLS

revoke all on schema content, app, audit, private from public, anon, authenticated;
grant usage on schema content, app, audit to anon, authenticated;
grant usage on schema private to authenticated;

comment on schema content is 'Contenido público: solo lectura de filas publicadas';
comment on schema app is 'Operación, clientes y cumplimiento: acceso por RLS';
comment on schema audit is 'Auditoría inmutable: solo lectura para roles internos';
comment on schema private is 'Funciones security definer de apoyo a RLS';

-- ======================================================================
-- ARCHIVO: supabase/migrations/0002_rls_helpers.sql
-- ======================================================================

-- Sprint 0 · Funciones de apoyo a las políticas RLS (S2 las consumirá).
create or replace function private.current_claims()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb,
    '{}'::jsonb
  );
$$;

create or replace function private.has_good_role()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_claims() ->> 'role', '') in
    ('admin', 'compliance', 'operations', 'advisor');
$$;

create or replace function private.client_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select value::uuid
  from jsonb_array_elements_text(
    coalesce(private.current_claims() -> 'client_ids', '[]'::jsonb)
  ) as value
  union
  select nullif(private.current_claims() ->> 'client_id', '')::uuid
  where nullif(private.current_claims() ->> 'client_id', '') is not null;
$$;

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function private.current_claims() from public, anon;
revoke all on function private.has_good_role() from public, anon;
revoke all on function private.client_ids() from public, anon;
revoke all on function private.touch_updated_at() from public, anon;
grant execute on function private.current_claims() to authenticated;
grant execute on function private.has_good_role() to authenticated;
grant execute on function private.client_ids() to authenticated;
grant execute on function private.touch_updated_at() to authenticated;

-- ======================================================================
-- ARCHIVO: supabase/migrations/0003_audit_log.sql
-- ======================================================================

-- Sprint 0 · Tabla de auditoría y helper de escritura para futuras tablas.
create table if not exists audit.audit_log (
  id             bigint generated always as identity primary key,
  actor          text not null,
  action         text not null,
  entity         text not null,
  entity_id      text,
  ip             inet,
  occurred_at    timestamptz not null default now(),
  correlation_id text
);

create index if not exists audit_log_occurred_at_idx on audit.audit_log (occurred_at desc);
create index if not exists audit_log_correlation_idx on audit.audit_log (correlation_id);

create or replace function private.audit_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claims jsonb := private.current_claims();
  v_headers jsonb := coalesce(
    nullif(current_setting('request.headers', true), '')::jsonb,
    '{}'::jsonb
  );
begin
  insert into audit.audit_log (actor, action, entity, entity_id, ip, correlation_id)
  values (
    coalesce(v_claims ->> 'sub', session_user),
    tg_op,
    tg_table_schema || '.' || tg_table_name,
    case when tg_op = 'DELETE' then to_jsonb(old) ->> 'id'
         else to_jsonb(new) ->> 'id' end,
    nullif(split_part(coalesce(v_headers ->> 'x-forwarded-for', ''), ',', 1), '')::inet,
    nullif(v_headers ->> 'x-correlation-id', '')
  );
  return coalesce(new, old);
end;
$$;

alter table audit.audit_log enable row level security;
revoke all on audit.audit_log from anon, authenticated;
grant select on audit.audit_log to authenticated;

drop policy if exists audit_log_read_internal on audit.audit_log;
create policy audit_log_read_internal on audit.audit_log
for select to authenticated
using (private.has_good_role());

revoke all on function private.audit_insert() from public, anon;
grant execute on function private.audit_insert() to authenticated;

-- ======================================================================
-- ARCHIVO: supabase/migrations/0004_auth_claims.sql
-- ======================================================================

-- Sprint 1 · RBAC de negocio.
-- El claim `role` del JWT es el rol de base de datos (authenticated) y NO el
-- rol funcional. ORIÓN inyecta `app_role` y `client_id` con el custom access
-- token hook (supabase/hooks/custom_access_token.sql). Estas funciones pasan a
-- leer `app_role`, con compatibilidad temporal con `role` para instalaciones
-- que aún no activaron el hook.

create or replace function private.has_good_role()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    private.current_claims() ->> 'app_role',
    private.current_claims() ->> 'role',
    ''
  ) in ('admin', 'compliance', 'operations', 'advisor');
$$;

create or replace function private.current_app_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    private.current_claims() ->> 'app_role',
    private.current_claims() ->> 'role'
  );
$$;

comment on function private.has_good_role() is
  'Autoriza roles internos usando el custom claim app_role del JWT verificado';

revoke all on function private.has_good_role() from public, anon;
revoke all on function private.current_app_role() from public, anon;
grant execute on function private.has_good_role() to authenticated;
grant execute on function private.current_app_role() to authenticated;

-- ======================================================================
-- ARCHIVO: supabase/hooks/custom_access_token.sql
-- ======================================================================

-- Sprint 1 · Custom access token hook de GoTrue.
-- Inyecta el rol funcional y el cliente en el JWT verificado, de modo que RLS
-- pueda decidir sin consultar la tabla de usuarios en cada petición.
--
-- Instalación en el VPS:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/hooks/custom_access_token.sql
-- Variables en docker-compose.yml (servicio auth):
--   GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_ENABLED=true
--   GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_URI=pg-functions://postgres/public/custom_access_token_hook

create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claims jsonb := coalesce(event -> 'claims', '{}'::jsonb);
  v_meta   jsonb := '{}'::jsonb;
begin
  if nullif(event ->> 'user_id', '') is not null then
    select coalesce(u.raw_app_meta_data, '{}'::jsonb)
      into v_meta
      from auth.users u
     where u.id = (event ->> 'user_id')::uuid;
  end if;

  -- GoTrue exige el resultado envuelto en {"claims": {...}}; los claims
  -- añadidos directamente al event se descartan al firmar el JWT.
  v_claims := v_claims || jsonb_build_object(
    'app_role',  coalesce(v_meta ->> 'role', ''),
    'client_id', coalesce(v_meta ->> 'client_id', '')
  );
  return jsonb_build_object('claims', v_claims);
end;
$$;

comment on function public.custom_access_token_hook(jsonb) is
  'Añade app_role y client_id desde app_metadata al JWT de Supabase Auth';

revoke all on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
  end if;
end
$$;


-- Verificación
select 'esquemas' as control, case when (select count(*) from pg_namespace where nspname in ('content','app','audit','private'))=4 then 'OK' else 'FALLO' end as resultado
union all select 'audit_log', case when to_regclass('audit.audit_log') is not null then 'OK' else 'FALLO' end
union all select 'helpers_rls', case when (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='private' and p.proname in ('has_good_role','current_app_role'))=2 then 'OK' else 'FALLO' end
union all select 'hook_jwt', case when to_regprocedure('public.custom_access_token_hook(jsonb)') is not null then 'OK' else 'FALLO' end
union all select 'hook_claims', case when public.custom_access_token_hook('{"user_id":"00000000-0000-0000-0000-000000000000"}'::jsonb) -> 'claims' ? 'app_role' then 'OK' else 'FALLO' end;
