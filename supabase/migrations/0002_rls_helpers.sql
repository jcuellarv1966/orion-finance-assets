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
