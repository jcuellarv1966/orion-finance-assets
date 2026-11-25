-- Sprint 8 · SQL completo para aplicar en el VPS.
-- Sprint 8 · S8-03: Tabla de tickets de soporte (UC-11) y firmas de mandato (UC-08).
-- app.mandates ya existe desde S2 con columnas signed_at y document_url.
-- Se añade tabla de tickets de soporte con RLS por cliente y roles internos.

create table if not exists app.support_tickets (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null references app.clients (id) on delete cascade,
  subject     text not null check (length(trim(subject)) > 0),
  description text not null check (length(trim(description)) > 0),
  status      text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists support_tickets_client_idx
  on app.support_tickets (client_id, created_at desc);

alter table app.support_tickets enable row level security;
revoke all on app.support_tickets from anon, authenticated;

drop policy if exists support_tickets_client_read on app.support_tickets;
create policy support_tickets_client_read on app.support_tickets
for select to authenticated
using (client_id in (select private.client_ids()));

drop policy if exists support_tickets_client_insert on app.support_tickets;
create policy support_tickets_client_insert on app.support_tickets
for insert to authenticated
with check (client_id in (select private.client_ids()));

drop policy if exists support_tickets_staff_manage on app.support_tickets;
create policy support_tickets_staff_manage on app.support_tickets
for all to authenticated
using (private.has_good_role())
with check (private.has_good_role());

grant all on app.support_tickets to service_role;

comment on table app.support_tickets is
  'Tickets de soporte de clientes; lectura restringida al cliente titular y roles internos.';
comment on column app.support_tickets.status is
  'Estado del ticket: open, in_progress, resolved, closed';
