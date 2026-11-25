-- Sprint 7/S8 · Políticas RLS para app.mandates y app.notifications.
begin;
select plan(8);

select has_table('app', 'mandates', 'app.mandates');
select has_table('app', 'notifications', 'app.notifications');

select is(
  (select count(*) from pg_tables
    where schemaname = 'app' and tablename = 'mandates' and rowsecurity)::int,
  1,
  'RLS activo en app.mandates'
);
select is(
  (select count(*) from pg_tables
    where schemaname = 'app' and tablename = 'notifications' and rowsecurity)::int,
  1,
  'RLS activo en app.notifications'
);

select is(
  (select count(*) from pg_policies
    where schemaname = 'app' and tablename = 'mandates'
      and policyname = 'mandates_client_read')::int,
  1,
  'política mandates_client_read'
);
select is(
  (select count(*) from pg_policies
    where schemaname = 'app' and tablename = 'mandates'
      and policyname = 'mandates_staff_manage')::int,
  1,
  'política mandates_staff_manage'
);
select is(
  (select count(*) from pg_policies
    where schemaname = 'app' and tablename = 'notifications'
      and policyname = 'notifications_client_read')::int,
  1,
  'política notifications_client_read'
);
select is(
  (select count(*) from pg_policies
    where schemaname = 'app' and tablename = 'notifications'
      and policyname = 'notifications_staff_manage')::int,
  1,
  'política notifications_staff_manage'
);

select * from finish();
rollback;
