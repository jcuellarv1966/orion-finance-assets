-- Sprint 6 · invariantes PMS y conciliación (Postgres vanilla).
do $$
begin
  assert to_regclass('app.sab_extract') is not null, 'tabla app.sab_extract';
  assert to_regclass('app.reconciliation_log') is not null, 'tabla app.reconciliation_log';
  assert to_regclass('app.vw_client_twr') is not null, 'vista app.vw_client_twr';
  assert exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app' and p.proname = 'import_sab_extract'
  ), 'función app.import_sab_extract';
  assert exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app' and p.proname = 'snapshot_reconciliation'
  ), 'función app.snapshot_reconciliation';
  assert exists (
    select 1 from pg_constraint
    where conrelid = 'app.sab_extract'::regclass and conname = 'sab_extract_unique_row'
  ), 'constraint de idempotencia del extracto';
  assert exists (
    select 1 from pg_constraint
    where conrelid = 'app.reconciliation_log'::regclass and conname = 'reconciliation_log_unique'
    and contype = 'u'
  ), 'constraint diaria única de conciliación';
  assert (select relrowsecurity from pg_class where oid = 'app.sab_extract'::regclass),
    'RLS activo en app.sab_extract';
  assert (select pg_get_viewdef('app.vw_daily_reconciliation'::regclass) like '%sab_extract%'),
    'conciliación usa el extracto SAB';

  raise notice 'OK · S6 PMS y conciliación';
end $$;
