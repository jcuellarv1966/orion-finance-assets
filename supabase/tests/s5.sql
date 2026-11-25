-- Sprint 5 · UC-03/UC-04: altas y revisión KYC con aal2.
begin;
select plan(8);

select has_function('app', 'submit_kyc',
  array['uuid', 'numeric', 'date', 'text'], 'app.submit_kyc');
select has_function('app', 'review_kyc',
  array['uuid', 'boolean', 'boolean', 'boolean', 'text'], 'app.review_kyc');
select has_column('app', 'kyc_records', 'dj_date', 'columna dj_date');
select has_column('app', 'kyc_records', 'rejection_reason', 'columna rejection_reason');

select is(
  (select count(*) from pg_constraint
    where conrelid = 'app.kyc_records'::regclass
      and conname = 'kyc_distinct_approver')::int,
  1,
  'constraint de aprobador distinto'
);
select is(
  (select count(*) from pg_constraint
    where conrelid = 'app.kyc_records'::regclass
      and conname = 'kyc_approval_complete')::int,
  1,
  'constraint de evidencia GAFI/OFAC'
);
select is(
  (select count(*) from pg_tables
    where schemaname = 'app' and tablename = 'kyc_records' and rowsecurity)::int,
  1,
  'RLS activo en app.kyc_records'
);
select is(
  (select count(*) from pg_policies
    where schemaname = 'app' and tablename = 'kyc_records'
      and policyname = 'kyc_records_staff_manage')::int,
  1,
  'política kyc_records_staff_manage'
);

select * from finish();
rollback;
