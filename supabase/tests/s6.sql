-- Sprint 6 · UC-09: extracto SAB, conciliación y TWR compuesto.
begin;
select plan(9);

select has_table('app', 'sab_extract', 'app.sab_extract');
select has_table('app', 'reconciliation_log', 'app.reconciliation_log');
select has_function('app', 'import_sab_extract',
  array['jsonb', 'text'], 'app.import_sab_extract');
select has_function('app', 'snapshot_reconciliation',
  array[]::text[], 'app.snapshot_reconciliation');
select has_view('app', 'vw_client_twr', 'app.vw_client_twr');
select has_column('app', 'sab_extract', 'source_file', 'columna source_file');
select is(
  (select count(*) from pg_tables
    where schemaname = 'app' and tablename in ('sab_extract', 'reconciliation_log')
      and rowsecurity)::int,
  2,
  'RLS activo en las dos tab nuevas'
);
select ok(
  (select count(*) from pg_policies
    where schemaname = 'app' and tablename in ('sab_extract', 'reconciliation_log')) = 2,
  'una política de lectura interna por tabla'
);
select ok(
  (select pg_get_viewdef('app.vw_daily_reconciliation'::regclass) like '%sab_extract%'),
  'la conciliación compara contra el extracto SAB'
);

select * from finish();
rollback;
