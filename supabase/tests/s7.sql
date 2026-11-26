-- Sprint 7 · UC-05/UC-06: extranet, RLS por cliente y estados de cuenta.
begin;
select plan(8);

select has_table('app', 'account_statements', 'app.account_statements');
select has_column('app', 'account_statements', 'period', 'columna period');
select has_column('app', 'account_statements', 'approved_at', 'columna approved_at');
select has_function('app', 'approve_statement', array['uuid'], 'app.approve_statement');
select ok(
  (select count(*) from pg_policies
    where schemaname = 'app' and tablename = 'mandates'
      and policyname in ('mandates_client_read', 'mandates_staff_manage')) = 2
  and not exists (
    select 1 from pg_policies
    where schemaname = 'app' and tablename = 'mandates'
      and policyname = 'mandates_read_scoped'
  ),
  'políticas RLS de mandatos vigentes (sin la obsoleta mandates_read_scoped)'
);
select is(
  (select count(*) from pg_tables
    where schemaname = 'app' and tablename = 'account_statements' and rowsecurity)::int,
  1,
  'RLS activo en app.account_statements'
);
select is(
  (select count(*) from pg_policies
    where schemaname = 'app' and tablename = 'account_statements')::int,
  2,
  'política interna y política de cliente'
);
select ok(
  to_regclass('app.vw_client_twr') is not null,
  'TWR compuesto disponible para la cartera'
);

select * from finish();
rollback;
