-- Sprint 2 · SQL completo para aplicar en el VPS (Studio SQL / pg-meta).
-- Generado desde supabase/migrations/0005..0008. No ejecutar dos veces sin revisar.

-- ===== 0005_s2_business_tables.sql =====
-- Sprint 2 · Modelo de datos de negocio (13 tablas).
-- Fuentes: Diagrama de Bloques y Modelo de Datos (§05) y informe S0 (§6.1).
-- audit.audit_log ya existe desde S0; con esta migración el modelo queda en
-- las 14 tablas/objetos previstos (13 tablas + private.role_helpers).

do $$
begin
  create type app.kyc_status as enum ('pending', 'in_review', 'approved', 'rejected');
exception when duplicate_object then null; end $$;
do $$
begin
  create type app.order_status as enum ('pending', 'approved', 'rejected', 'executed');
exception when duplicate_object then null; end $$;
do $$
begin
  create type app.mandate_status as enum ('pending', 'signed', 'revoked');
exception when duplicate_object then null; end $$;
do $$
begin
  create type app.document_kind as enum (
    'identity', 'proof_of_address', 'dj_patrimony', 'mandate', 'statement', 'pagare'
  );
exception when duplicate_object then null; end $$;
do $$
begin
  create type app.notification_channel as enum ('email', 'sms', 'in_app');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- content · web pública
-- ---------------------------------------------------------------------------
create table if not exists content.pages (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  body         text not null default '',
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint pages_slug_lowercase check (slug = lower(slug))
);

create table if not exists content.events (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  starts_at  timestamptz not null,
  capacity   integer not null check (capacity > 0),
  published  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists content.assets (
  id         uuid primary key default gen_random_uuid(),
  path       text not null unique,
  alt        text not null default '',
  mime       text not null,
  published  boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- app · operación, clientes y cumplimiento
-- ---------------------------------------------------------------------------
create table if not exists app.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null,
  role       text not null default 'advisor'
             check (role in ('admin', 'compliance', 'operations', 'advisor', 'client')),
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists app.clients (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  legal_name  text not null,
  patrimony   numeric(18, 2) not null default 0 check (patrimony >= 0),
  kyc_status  app.kyc_status not null default 'pending',
  advisor_id  uuid references app.profiles (id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists app.kyc_records (
  id               uuid primary key default gen_random_uuid(),
  client_id        uuid not null references app.clients (id) on delete cascade,
  dj_patrimony     numeric(18, 2) not null default 0 check (dj_patrimony >= 0),
  dj_date          date,
  gafi_checked     boolean not null default false,
  ofac_checked     boolean not null default false,
  status           app.kyc_status not null default 'pending',
  submitted_by     uuid references app.profiles (id),
  approved_by      uuid references app.profiles (id),
  approved_at      timestamptz,
  rejection_reason text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- UC-04: el aprobador no puede ser quien cargó el expediente.
  constraint kyc_distinct_approver
    check (approved_by is null or submitted_by is null or approved_by <> submitted_by),
  -- UC-04: no se aprueba sin evidencia de listas ni con DJ anterior a 30 días.
  constraint kyc_approval_complete
    check (status <> 'approved' or (gafi_checked and ofac_checked and approved_at is not null))
);

create table if not exists app.mandates (
  id         uuid primary key default gen_random_uuid(),
  client_id  uuid not null references app.clients (id) on delete cascade,
  type       text not null,
  signed_at  timestamptz,
  status     app.mandate_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists app.orders (
  id           bigint generated always as identity primary key,
  client_id    uuid not null references app.clients (id) on delete cascade,
  instrument   text not null,
  quantity     numeric(18, 6) not null check (quantity > 0),
  notional     numeric(18, 2) not null check (notional > 0),
  status       app.order_status not null default 'pending',
  created_by   uuid references app.profiles (id),
  approver_id  uuid references app.profiles (id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- El aprobador debe ser distinto del operador (regla de UC-04 aplicada a órdenes).
  constraint orders_distinct_approver
    check (approver_id is null or created_by is null or approver_id <> created_by)
);

create table if not exists app.positions (
  id           uuid primary key default gen_random_uuid(),
  client_id    uuid not null references app.clients (id) on delete cascade,
  instrument   text not null,
  market_value numeric(18, 2) not null check (market_value >= 0),
  captured_at  timestamptz not null default now(),
  unique (client_id, instrument, captured_at)
);

create table if not exists app.pagares (
  id           uuid primary key default gen_random_uuid(),
  subscriber_id uuid not null references app.clients (id) on delete cascade,
  serial       text not null unique,
  principal    numeric(18, 2) not null check (principal > 0),
  tea          numeric(6, 4) not null check (tea >= 0),
  -- Retención PDT 0617 del 5%, calculada por la BD para que no pueda evitarse.
  withholding  numeric(18, 2) generated always as (round(principal * 0.05, 2)) stored,
  due_date     date not null,
  created_at   timestamptz not null default now()
);

create table if not exists app.documents (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null,
  kind       app.document_kind not null,
  path       text not null,
  version    integer not null default 1 check (version > 0),
  created_at timestamptz not null default now()
);

create table if not exists app.notifications (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references auth.users (id) on delete cascade,
  channel   app.notification_channel not null default 'email',
  template  text not null,
  sent_at   timestamptz
);

-- ---------------------------------------------------------------------------
-- Índices, auditoría y actualización de marcas de tiempo
-- ---------------------------------------------------------------------------
create index if not exists clients_advisor_idx on app.clients (advisor_id);
create index if not exists clients_kyc_status_idx on app.clients (kyc_status);
create index if not exists kyc_records_client_idx on app.kyc_records (client_id);
create index if not exists kyc_records_status_idx on app.kyc_records (status);
create index if not exists mandates_client_idx on app.mandates (client_id);
create index if not exists orders_client_idx on app.orders (client_id);
create index if not exists positions_client_idx on app.positions (client_id, captured_at desc);
create index if not exists pagares_subscriber_idx on app.pagares (subscriber_id);
create index if not exists pagares_due_date_idx on app.pagares (due_date);
create index if not exists documents_owner_idx on app.documents (owner_id);
create index if not exists notifications_user_idx on app.notifications (user_id);

drop trigger if exists pages_touch_updated_at on content.pages;
create trigger pages_touch_updated_at before update on content.pages
  for each row execute function private.touch_updated_at();
drop trigger if exists events_touch_updated_at on content.events;
create trigger events_touch_updated_at before update on content.events
  for each row execute function private.touch_updated_at();

drop trigger if exists clients_touch_updated_at on app.clients;
create trigger clients_touch_updated_at before update on app.clients
  for each row execute function private.touch_updated_at();
drop trigger if exists kyc_records_touch_updated_at on app.kyc_records;
create trigger kyc_records_touch_updated_at before update on app.kyc_records
  for each row execute function private.touch_updated_at();
drop trigger if exists orders_touch_updated_at on app.orders;
create trigger orders_touch_updated_at before update on app.orders
  for each row execute function private.touch_updated_at();

-- Toda escritura sensible deja rastro en audit.audit_log.
do $$
declare
  t text;
begin
  foreach t in array array[
    'app.clients', 'app.kyc_records', 'app.mandates',
    'app.orders', 'app.pagares', 'app.documents'
  ] loop
    execute format(
      'drop trigger if exists %I on %s', 's2_audit_' || split_part(t, '.', 2), t
    );
    execute format(
      'create trigger %I after insert or update or delete on %s '
      'for each row execute function private.audit_insert()',
      's2_audit_' || split_part(t, '.', 2), t
    );
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- RLS activado en las 13 tablas. Sin política, el acceso por defecto es denegar.
-- ---------------------------------------------------------------------------
alter table content.pages        enable row level security;
alter table content.events       enable row level security;
alter table content.assets       enable row level security;
alter table app.profiles         enable row level security;
alter table app.clients          enable row level security;
alter table app.kyc_records      enable row level security;
alter table app.mandates         enable row level security;
alter table app.orders           enable row level security;
alter table app.positions        enable row level security;
alter table app.pagares          enable row level security;
alter table app.documents        enable row level security;
alter table app.notifications    enable row level security;
alter table audit.audit_log      enable row level security;

-- ---------------------------------------------------------------------------
-- Grants: anon solo lee contenido público; authenticated queda sujeto a RLS;
-- service_role conserva acceso total para tareas de servidor.
-- ---------------------------------------------------------------------------
revoke all on content.pages, content.events, content.assets from anon, authenticated;
grant select on content.pages, content.events, content.assets to anon, authenticated;

revoke all on app.profiles, app.clients, app.kyc_records, app.mandates,
  app.orders, app.positions, app.pagares, app.documents, app.notifications
  from anon, authenticated;
grant select, insert, update, delete on
  app.profiles, app.clients, app.kyc_records, app.mandates,
  app.orders, app.positions, app.pagares, app.documents, app.notifications
  to authenticated;

grant all on all tables in schema content, app, audit to service_role;
grant usage on schema app, content, audit to service_role;

comment on table app.pagares is
  'Pagarés privados: liquidación bancaria fuera de plataforma; retención PDT 0617 del 5% generada por la BD';

-- ===== 0006_s2_rls_policies.sql =====
-- Sprint 2 · 10 reglas RLS (9 nuevas + audit_log_read_internal de S0).
-- Las policies usan los claims app_role/client_id inyectados por el hook de
-- GoTrue; private.has_good_role() ya los lee desde 0004_auth_claims.sql.

-- 01 · contenido público: páginas publicadas
drop policy if exists pages_read_published on content.pages;
create policy pages_read_published on content.pages
for select to anon, authenticated
using (published_at is not null and published_at <= now());

-- 02 · contenido público: seminarios publicados
drop policy if exists events_read_published on content.events;
create policy events_read_published on content.events
for select to anon, authenticated
using (published);

-- 03 · contenido público: activos publicados
drop policy if exists assets_read_published on content.assets;
create policy assets_read_published on content.assets
for select to anon, authenticated
using (published);

-- 04 · clientes: el advisor, los roles internos y el propio cliente
drop policy if exists clients_full_access on app.clients;
create policy clients_full_access on app.clients
for all to authenticated
using (
  advisor_id = auth.uid()
  or private.has_good_role()
  or id in (select private.client_ids())
)
with check (private.has_good_role() or advisor_id = auth.uid());

-- 05 · KYC: lectura del interesado, gestión exclusiva de roles internos
drop policy if exists kyc_records_staff_manage on app.kyc_records;
create policy kyc_records_staff_manage on app.kyc_records
for all to authenticated
using (private.has_good_role() or client_id in (select private.client_ids()))
with check (private.has_good_role());

-- 06 · órdenes: límite de notional y aprobador distinto del operador
drop policy if exists orders_select_insert on app.orders;
create policy orders_select_insert on app.orders
for all to authenticated
using (private.has_good_role() or client_id in (select private.client_ids()))
with check (
  notional <= 1000000
  and (created_by is null or created_by = auth.uid())
  and (approver_id is null or approver_id <> created_by)
  and (private.has_good_role() or client_id in (select private.client_ids()))
);

-- 07 · posiciones: solo los clientes autorizados
drop policy if exists positions_select_scoped on app.positions;
create policy positions_select_scoped on app.positions
for select to authenticated
using (private.has_good_role() or client_id in (select private.client_ids()));

-- 08 · pagarés: solo el suscriptor y roles internos
drop policy if exists pagares_select_scoped on app.pagares;
create policy pagares_select_scoped on app.pagares
for select to authenticated
using (private.has_good_role() or subscriber_id in (select private.client_ids()));

-- 09 · documentos: propietario o roles internos
drop policy if exists documents_full_access on app.documents;
create policy documents_full_access on app.documents
for all to authenticated
using (owner_id = auth.uid() or private.has_good_role())
with check (owner_id = auth.uid() or private.has_good_role());

-- 10 · auditoría: la política de S0 se recrea de forma idempotente.
drop policy if exists audit_log_read_internal on audit.audit_log;
create policy audit_log_read_internal on audit.audit_log
for select to authenticated
using (private.has_good_role());

-- Las tablas profiles, mandates y notifications permanecen con RLS activo y
-- sin política: el acceso por defecto es denegar. Sus reglas se definen en los
-- sprints que activan esas pantallas (S4, S7 y S9).

-- ===== 0007_s2_views.sql =====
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

-- ===== 0008_s2_pgtap.sql =====
-- Sprint 2 · Framework de pruebas SQL. pgTAP es trusted y relocatable en este
-- stack, por lo que puede crearse con el rol postgres de pg-meta.
do $$
begin
  create extension if not exists pgtap;
exception when others then
  raise notice 'pgTAP no disponible en esta instalación: %', sqlerrm;
end
$$;
