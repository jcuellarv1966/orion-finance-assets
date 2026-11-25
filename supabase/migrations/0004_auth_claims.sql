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
