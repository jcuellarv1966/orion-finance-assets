-- Sprint 5 · invariantes KYC (Postgres vanilla).
do $$
begin
  assert exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app' and p.proname = 'submit_kyc'
  ), 'función app.submit_kyc';
  assert exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app' and p.proname = 'review_kyc'
  ), 'función app.review_kyc';
  assert exists (
    select 1 from information_schema.columns
    where table_schema = 'app' and table_name = 'kyc_records' and column_name = 'dj_date'
  ), 'columna dj_date';
  assert exists (
    select 1 from pg_constraint
    where conrelid = 'app.kyc_records'::regclass and conname = 'kyc_distinct_approver'
  ), 'constraint kyc_distinct_approver';
  assert exists (
    select 1 from pg_constraint
    where conrelid = 'app.kyc_records'::regclass and conname = 'kyc_approval_complete'
  ), 'constraint kyc_approval_complete';
  assert (select relrowsecurity from pg_class where oid = 'app.kyc_records'::regclass),
    'RLS activo en app.kyc_records';
  assert exists (
    select 1 from pg_trigger
    where tgrelid = 'app.kyc_records'::regclass
      and tgname = 'kyc_dj_vigente' and not tgisinternal
  ), 'trigger kyc_dj_vigente (DJ máximo 30 días)';

  raise notice 'OK · S5 KYC y cumplimiento';
end $$;
