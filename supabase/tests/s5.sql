-- Sprint 5 · UC-03/UC-04: altas y revisión KYC con aal2.
begin;
select plan(10);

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
select is(
  (select count(*) from pg_trigger
    where tgrelid = 'app.kyc_records'::regclass
      and tgname = 'kyc_dj_vigente' and not tgisinternal)::int,
  1,
  'trigger de DJ vigente (30 días)'
);

insert into app.clients (code, legal_name) values ('AUD-DJ-VIG', 'Auditoría DJ vigente');
insert into app.kyc_records (client_id, dj_date, status)
values ((select id from app.clients where code = 'AUD-DJ-VIG'), current_date - 31, 'pending');
select throws_ok(
  $$ update app.kyc_records
       set status = 'approved', gafi_checked = true, ofac_checked = true, approved_at = now()
     where client_id = (select id from app.clients where code = 'AUD-DJ-VIG') $$,
  '23514',
  null,
  'rechaza aprobación con DJ anterior a 30 días'
);

select * from finish();
rollback;
