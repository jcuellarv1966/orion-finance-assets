-- Sprint 7 · invariantes de la extranet (Postgres vanilla).
do $$
begin
  assert to_regclass('app.account_statements') is not null, 'tabla app.account_statements';
  assert exists (
    select 1 from information_schema.columns
    where table_schema = 'app' and table_name = 'account_statements' and column_name = 'period'
  ), 'columna period';
  assert exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app' and p.proname = 'approve_statement'
  ), 'función app.approve_statement';
  assert exists (
    select 1 from pg_policies
    where schemaname = 'app' and tablename = 'mandates' and policyname = 'mandates_client_read'
  ), 'política mandates_client_read';
  assert (select relrowsecurity from pg_class where oid = 'app.account_statements'::regclass),
    'RLS activo en app.account_statements';
  assert exists (
    select 1 from pg_policies
    where schemaname = 'app' and tablename = 'account_statements'
      and policyname = 'account_statements_client_read'
  ), 'lectura del cliente solo con estado aprobado';
  assert exists (
    select 1 from pg_constraint
    where conrelid = 'app.account_statements'::regclass and conname = 'account_statements_unique'
  ), 'unicidad por cliente y periodo';

  raise notice 'OK · S7 extranet y estados de cuenta';
end $$;
