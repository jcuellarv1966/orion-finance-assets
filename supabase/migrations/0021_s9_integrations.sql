-- Sprint 9 · Integraciones ERP/SUNAT y gobernanza P-11.
-- La cola existente (0011) se amplía a los nuevos destinos y lleva el
-- correlation_id y el event_id del sobre común de integraciones.

alter table app.notification_outbox drop constraint if exists notification_outbox_kind_check;
alter table app.notification_outbox
  add constraint notification_outbox_kind_check
  check (kind in ('seminar_confirmation', 'crm_registration', 'erp_sync', 'sunat_invoice'));

alter table app.notification_outbox add column if not exists correlation_id text;
alter table app.notification_outbox add column if not exists event_id text;

create index if not exists notification_outbox_correlation_idx
  on app.notification_outbox (correlation_id) where correlation_id is not null;
create index if not exists notification_outbox_event_idx
  on app.notification_outbox (event_id) where event_id is not null;

comment on table app.notification_outbox is
  'FR-X04 / P-11: cola de integraciones (SMTP, CRM, ERP y SUNAT) con idempotencia, correlation_id y reintentos';
comment on column app.notification_outbox.event_id is
  'P-11 · identificador único del evento; la clave de idempotencia se deriva de event_id y destino';
