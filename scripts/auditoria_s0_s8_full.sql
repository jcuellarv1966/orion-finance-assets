-- ORIÓN · Auditoría S0–S8 · Artefacto único para el VPS
-- 1) Aplica la migración 0020 (trigger de DJ vigente, 30 días).
-- 2) Ejecuta el pgTAP S5 ampliado a 10 pruebas.
-- Idempotente: la migración usa create or replace + drop trigger if exists.
-- El bloque pgTAP va en transacción y hace rollback: no deja datos de prueba.

-- 01 · Migración 0020_s5_dj_vigencia.sql
create or replace function app.verificar_dj_vigente_kyc()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'approved'
     and (new.dj_date is null
          or new.dj_date < (current_date - interval '30 days')::date) then
    raise exception 'DJ no vigente: debe tener como máximo 30 días'
      using errcode = '23514',
            detail = 'dj_date=' || coalesce(new.dj_date::text, 'null');
  end if;
  return new;
end $$;

drop trigger if exists kyc_dj_vigente on app.kyc_records;
create trigger kyc_dj_vigente
  before insert or update of status, dj_date on app.kyc_records
  for each row execute function app.verificar_dj_vigente_kyc();

comment on function app.verificar_dj_vigente_kyc() is
  'UC-04 · bloquea aprobaciones con DJ anterior a 30 días (defensa en profundidad)';

-- 02 · supabase/tests/s5.sql (pgTAP, plan 10)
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
