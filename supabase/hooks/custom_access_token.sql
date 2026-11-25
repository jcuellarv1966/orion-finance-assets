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
