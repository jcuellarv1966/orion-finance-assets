-- Sprint 2 · 5 vistas con security_invoker = true (PostgreSQL 15+).
-- Ninguna vista elude RLS: se evalúa con los permisos del usuario que consulta.

create or replace view content.vw_public_pages with (security_invoker = true) as
select id, slug, title, body, published_at
from content.pages
where published_at is not null and published_at <= now();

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
       case
         when p.first_value > 0
           then round((p.last_value - p.first_value) / p.first_value, 6)
         else 0
       end as twr,
       (
         select k.status
         from app.kyc_records k
         where k.client_id = c.id
         order by k.created_at desc
         limit 1
       ) as last_kyc_status
from app.clients c
left join pos p on p.client_id = c.id;

create or replace view app.vw_pending_kyc with (security_invoker = true) as
select k.id as kyc_id,
       k.client_id,
       c.code,
       c.legal_name,
       k.status,
       k.dj_patrimony,
       k.gafi_checked,
       k.ofac_checked,
       k.submitted_by,
       k.created_at
from app.kyc_records k
join app.clients c on c.id = k.client_id
where k.status in ('pending', 'in_review')
  and k.approved_at is null;

-- S6 sustituirá la columna SAB por la importación real del archivo de la gestora.
create or replace view app.vw_daily_reconciliation with (security_invoker = true) as
with p as (
  select client_id, sum(market_value) as pms
  from app.positions
  group by client_id
), o as (
  select client_id, sum(notional) as sab
  from app.orders
  where status in ('approved', 'executed')
  group by client_id
)
select coalesce(p.client_id, o.client_id) as client_id,
       coalesce(p.pms, 0) as pms,
       coalesce(o.sab, 0) as sab,
       coalesce(p.pms, 0) - coalesce(o.sab, 0) as difference,
       current_date as captured_on
from p
full join o on p.client_id = o.client_id;

create or replace view app.vw_pagare_maturity with (security_invoker = true) as
select p.id as pagare_id,
       p.serial,
       c.legal_name,
       p.principal,
       p.tea,
       p.withholding,
       p.due_date,
       (p.due_date - current_date) as days_to_maturity
from app.pagares p
join app.clients c on c.id = p.subscriber_id
where p.due_date between current_date and current_date + 15;

revoke all on content.vw_public_pages from anon, authenticated;
grant select on content.vw_public_pages to anon, authenticated;

revoke all on app.vw_client_summary, app.vw_pending_kyc,
  app.vw_daily_reconciliation, app.vw_pagare_maturity from anon, authenticated;
grant select on app.vw_client_summary, app.vw_pending_kyc,
  app.vw_daily_reconciliation, app.vw_pagare_maturity to authenticated;

grant select on all tables in schema content, app to service_role;
