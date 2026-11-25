-- Sprint 8 · UC-11: Tickets de soporte (app.support_tickets).
begin;
select plan(7);

select has_table('app', 'support_tickets', 'app.support_tickets');
select has_column('app', 'support_tickets', 'client_id', 'columna client_id');
select has_column('app', 'support_tickets', 'subject', 'columna subject');
select has_column('app', 'support_tickets', 'description', 'columna description');
select has_column('app', 'support_tickets', 'status', 'columna status');
select is(
  (select count(*) from pg_tables
    where schemaname = 'app' and tablename = 'support_tickets' and rowsecurity)::int,
  1,
  'RLS activo en app.support_tickets'
);
select is(
  (select count(*) from pg_policies
    where schemaname = 'app' and tablename = 'support_tickets'
      and policyname = 'support_tickets_client_read')::int,
  1,
  'política support_tickets_client_read'
);

select * from finish();
rollback;
