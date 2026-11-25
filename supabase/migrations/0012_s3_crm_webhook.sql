-- Sprint 3 · S3-09: bandeja de entrada del CRM (INT-02 bidireccional).
-- Los webhooks se verifican con HMAC-SHA256 en el Route Handler y se guardan
-- crudos para auditoría. Sin políticas RLS: solo service_role puede escribir.

create table if not exists app.crm_webhook_events (
  id            bigint generated always as identity primary key,
  event_type    text not null default 'crm.update',
  payload       jsonb not null,
  received_at   timestamptz not null default now()
);

create index if not exists crm_webhook_events_received_idx
  on app.crm_webhook_events (received_at desc);

alter table app.crm_webhook_events enable row level security;
revoke all on app.crm_webhook_events from anon, authenticated;
grant all on app.crm_webhook_events to service_role;

comment on table app.crm_webhook_events is
  'INT-02: eventos entrantes del CRM verificados por HMAC; Supabase es la fuente de verdad';
