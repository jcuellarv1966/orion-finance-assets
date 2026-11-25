-- Sprint 6 · SQL completo para aplicar en el VPS.
-- ARCHIVO: supabase/migrations/0015_s6_pms.sql
-- Sprint 6 · S6-01/S6-06: PMS y conciliación (UC-09, P-05/P-06).
-- Supabase sigue siendo la fuente de verdad; el extracto SAB se importa y se
-- compara con las posiciones del PMS. RLS activo y escrituras por RPC.

-- 01 · Extracto del custodio SAB.
create table if not exists app.sab_extract (
  id           bigint generated always as identity primary key,
  client_id    uuid not null references app.clients (id) on delete cascade,
  instrument   text not null,
  market_value numeric(18, 2) not null check (market_value >= 0),
  quantity     numeric(18, 6),
  captured_at  timestamptz not null default now(),
  source_file  text,
  imported_by  uuid references app.profiles (id),
  created_at   timestamptz not null default now(),
  constraint sab_extract_unique_row unique (client_id, instrument, captured_at)
);
create index if not exists sab_extract_client_idx
  on app.sab_extract (client_id, captured_at desc);
alter table app.sab_extract enable row level security;
revoke all on app.sab_extract from anon, authenticated;
drop policy if exists sab_extract_read_internal on app.sab_extract;
create policy sab_extract_read_internal on app.sab_extract
for select to authenticated using (private.has_good_role());
grant all on app.sab_extract to service_role;

-- 02 · Log de conciliación diaria (antes de las 08:00).
create table if not exists app.reconciliation_log (
  id          bigint generated always as identity primary key,
  captured_on date not null default current_date,
  client_id   uuid not null references app.clients (id) on delete cascade,
  pms         numeric(18, 2) not null default 0,
  sab         numeric(18, 2) not null default 0,
  difference  numeric(18, 2) not null default 0,
  estado      text not null default 'ok' check (estado in ('ok', 'bloqueado')),
  created_at  timestamptz not null default now(),
  constraint reconciliation_log_unique unique (captured_on, client_id)
);
create index if not exists reconciliation_log_fecha_idx
  on app.reconciliation_log (captured_on desc);
alter table app.reconciliation_log enable row level security;
revoke all on app.reconciliation_log from anon, authenticated;
drop policy if exists reconciliation_log_read_internal on app.reconciliation_log;
create policy reconciliation_log_read_internal on app.reconciliation_log
for select to authenticated using (private.has_good_role());
grant all on app.reconciliation_log to service_role;

-- 03 · Importación idempotente del extracto (upsert por cliente/instrumento/fecha).
create or replace function app.import_sab_extract(
  p_filas jsonb,
  p_source_file text default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_fila jsonb;
  v_client uuid;
  v_procesadas integer := 0;
  v_errores jsonb := '[]'::jsonb;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'unauthenticated');
  end if;
  if not private.has_good_role() then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if p_filas is null or jsonb_typeof(p_filas) <> 'array' then
    return jsonb_build_object('ok', false, 'error', 'invalid_payload');
  end if;

  for v_fila in select value from jsonb_array_elements(p_filas) loop
    begin
      v_client := nullif(v_fila ->> 'client_id', '')::uuid;
      if v_client is null then
        select id into v_client from app.clients where code = v_fila ->> 'client_code';
      end if;
      if v_client is null then
        raise exception 'cliente desconocido';
      end if;
      if nullif(v_fila ->> 'instrument', '') is null then
        raise exception 'instrumento vacío';
      end if;

      insert into app.sab_extract
        (client_id, instrument, market_value, quantity, captured_at, source_file, imported_by)
      values (
        v_client,
        v_fila ->> 'instrument',
        (v_fila ->> 'market_value')::numeric,
        nullif(v_fila ->> 'quantity', '')::numeric,
        coalesce((v_fila ->> 'captured_at')::timestamptz, now()),
        p_source_file,
        auth.uid()
      )
      on conflict (client_id, instrument, captured_at) do update
        set market_value = excluded.market_value,
            quantity = excluded.quantity,
            source_file = excluded.source_file,
            imported_by = excluded.imported_by;

      v_procesadas := v_procesadas + 1;
    exception when others then
      v_errores := v_errores || jsonb_build_array(sqlerrormessage);
    end;
  end loop;

  return jsonb_build_object(
    'ok', true, 'procesadas', v_procesadas, 'errores', v_errores
  );
end $$;

-- 04 · Snapshot diario:Guarda diferencias y bloquea las que superan S/ 1.
create or replace function app.snapshot_reconciliation()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  insert into app.reconciliation_log
    (captured_on, client_id, pms, sab, difference, estado)
  select captured_on, client_id, pms, sab, difference,
         case when abs(difference) > 1 then 'bloqueado' else 'ok' end
  from app.vw_daily_reconciliation
  on conflict (captured_on, client_id) do update
    set pms = excluded.pms, sab = excluded.sab,
        difference = excluded.difference, estado = excluded.estado;

  return jsonb_build_object(
    'ok', true,
    'registros', (select count(*) from app.reconciliation_log where captured_on = current_date),
    'bloqueados', (
      select count(*) from app.reconciliation_log
      where captured_on = current_date and estado = 'bloqueado'
    )
  );
end $$;

-- 05 · Conciliación real PMS vs SAB (ya no usa órdenes aprobadas).
create or replace view app.vw_daily_reconciliation with (security_invoker = true) as
with p as (
  select client_id, sum(market_value) as pms
  from app.positions group by client_id
),
s as (
  select client_id, sum(market_value) as sab
  from app.sab_extract group by client_id
)
select coalesce(p.client_id, s.client_id) as client_id,
       coalesce(p.pms, 0) as pms,
       coalesce(s.sab, 0) as sab,
       coalesce(p.pms, 0) - coalesce(s.sab, 0) as difference,
       current_date as captured_on
from p full join s on p.client_id = s.client_id;

-- 06 · TWR compuesto: exp(sum(ln(1 + r))) - 1, por cliente.
create or replace view app.vw_client_twr with (security_invoker = true) as
with series as (
  select client_id, instrument, captured_at, market_value,
         lag(market_value) over (
           partition by client_id, instrument order by captured_at
         ) as previo
  from app.positions
),
retornos as (
  select client_id, instrument, captured_at,
         case when previo > 0 then (market_value - previo) / previo else 0 end as r
  from series where previo is not null
)
select client_id,
       exp(sum(ln(greatest(1 + r, 1e-9)))) - 1 as twr,
       count(*) as observaciones,
       min(captured_at) as desde,
       max(captured_at) as hasta
from retornos
group by client_id;

-- 07 · El resumen de clientes usa ahora el TWR compuesto.
create or replace view app.vw_client_summary with (security_invoker = true) as
with pos as (
  select client_id,
         sum(market_value) as aum,
         (array_agg(market_value order by captured_at desc))[1] as last_value,
         (array_agg(market_value order by captured_at asc))[1] as first_value
  from app.positions
  group by client_id
)
select c.id as client_id,
       c.code,
       c.legal_name,
       c.kyc_status,
       coalesce(p.aum, 0) as aum,
       coalesce(t.twr, 0) as twr,
       (
         select k.status from app.kyc_records k
         where k.client_id = c.id order by k.created_at desc limit 1
       ) as last_kyc_status
from app.clients c
left join pos p on p.client_id = c.id
left join app.vw_client_twr t on t.client_id = c.id;

revoke all on app.vw_client_twr from anon, authenticated;
grant select on app.vw_client_twr to authenticated, service_role;
grant select on app.vw_daily_reconciliation, app.vw_client_summary to service_role;

revoke all on function app.import_sab_extract(jsonb, text) from public;
revoke all on function app.snapshot_reconciliation() from public;
grant execute on function app.import_sab_extract(jsonb, text) to authenticated, service_role;
grant execute on function app.snapshot_reconciliation() to service_role;

comment on table app.sab_extract is 'Extractos del custodio SAB; fuente para la conciliación diaria';
comment on function app.import_sab_extract is 'UC-09 · importación idempotente del extracto SAB';
comment on function app.snapshot_reconciliation is 'P-06 · snapshot diario con bloqueo por diferencias';
