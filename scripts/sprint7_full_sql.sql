-- Sprint 7 · SQL completo para aplicar en el VPS.
-- ARCHIVO: supabase/migrations/0016_s7_extranet.sql
-- Sprint 7 · S7-01/S7-06: extranet cliente (UC-05/UC-06, P-03/P-07).
-- El cliente solo ve filas de su client_id; los roles internos gestionan.

-- 01 · Política de mandatos (diferida desde S2 hasta esta pantalla).
drop policy if exists mandates_read_scoped on app.mandates;
create policy mandates_read_scoped on app.mandates
for all to authenticated
using (private.has_good_role() or client_id in (select private.client_ids()))
with check (private.has_good_role());

-- 02 · Cierres mensuales aprobados para estados de cuenta.
create table if not exists app.account_statements (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null references app.clients (id) on delete cascade,
  period      date not null,
  status      text not null default 'pending' check (status in ('pending', 'approved')),
  approved_by uuid references app.profiles (id),
  approved_at timestamptz,
  created_at  timestamptz not null default now(),
  constraint account_statements_unique unique (client_id, period)
);
create index if not exists account_statements_client_idx
  on app.account_statements (client_id, period desc);
alter table app.account_statements enable row level security;
revoke all on app.account_statements from anon, authenticated;

drop policy if exists account_statements_internal_all on app.account_statements;
create policy account_statements_internal_all on app.account_statements
for all to authenticated
using (private.has_good_role())
with check (private.has_good_role());

drop policy if exists account_statements_client_read on app.account_statements;
create policy account_statements_client_read on app.account_statements
for select to authenticated
using (status = 'approved' and client_id in (select private.client_ids()));

grant all on app.account_statements to service_role;

-- 03 · Aprobación de un cierre mensual por roles internos con aal2.
create or replace function app.approve_statement(p_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_claims jsonb := private.current_claims();
  v_period date;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'unauthenticated');
  end if;
  if not private.has_good_role() then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if coalesce(v_claims ->> 'aal', '') <> 'aal2' then
    return jsonb_build_object('ok', false, 'error', 'mfa_required');
  end if;

  select period into v_period from app.account_statements
  where id = p_id and status = 'pending' for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  update app.account_statements
     set status = 'approved', approved_by = auth.uid(), approved_at = now()
   where id = p_id;

  return jsonb_build_object('ok', true, 'id', p_id, 'period', v_period);
end $$;

revoke all on function app.approve_statement(uuid) from public;
grant execute on function app.approve_statement(uuid) to authenticated, service_role;

comment on table app.account_statements is
  'Cierres mensuales; el cliente solo puede ver los aprobados por su client_id';
comment on function app.approve_statement is
  'UC-06 · aprueba un cierre mensual con rol interno y aal2';
