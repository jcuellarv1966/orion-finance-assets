-- Sprint 8 · Invariantes de tickets de soporte (Postgres vanilla).
do $$
begin
  assert to_regclass('app.support_tickets') is not null, 'tabla app.support_tickets';
  assert exists (
    select 1 from information_schema.columns
    where table_schema = 'app' and table_name = 'support_tickets' and column_name = 'client_id'
  ), 'columna client_id';
  assert exists (
    select 1 from information_schema.columns
    where table_schema = 'app' and table_name = 'support_tickets' and column_name = 'status'
  ), 'columna status';
  assert (select relrowsecurity from pg_class where oid = 'app.support_tickets'::regclass),
    'RLS activo en app.support_tickets';
  assert exists (
    select 1 from pg_policies
    where schemaname = 'app' and tablename = 'support_tickets'
      and policyname = 'support_tickets_client_read'
  ), 'política support_tickets_client_read';
  assert exists (
    select 1 from pg_policies
    where schemaname = 'app' and tablename = 'support_tickets'
      and policyname = 'support_tickets_client_insert'
  ), 'política support_tickets_client_insert';
  assert exists (
    select 1 from pg_policies
    where schemaname = 'app' and tablename = 'support_tickets'
      and policyname = 'support_tickets_staff_manage'
  ), 'política support_tickets_staff_manage';

  assert not exists (
    select 1 from pg_policies
    where schemaname = 'app' and tablename = 'mandates'
      and policyname = 'mandates_read_scoped'
  ), 'no debe existir la política redundante mandates_read_scoped';

  raise notice 'OK · S8 tickets de soporte y RLS de mandatos';
end $$;
