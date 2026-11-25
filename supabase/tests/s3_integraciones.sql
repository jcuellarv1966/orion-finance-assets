-- Sprint 3 · S3-08/S3-09: cola de correo y CRM, y webhook entrante.
-- Ejecutar contra la BD del VPS con pgTAP instalado por 0008_s2_pgtap.sql.
begin;
select plan(11);

select has_table('app', 'notification_outbox', 'app.notification_outbox');
select has_table('app', 'crm_webhook_events', 'app.crm_webhook_events');
select is(
  (select count(*) from pg_tables
    where schemaname = 'app' and tablename = 'notification_outbox' and rowsecurity)::int,
  1,
  'RLS activo en la cola'
);
select is(
  (select count(*) from pg_policies
    where schemaname = 'app' and tablename = 'notification_outbox')::int,
  0,
  'sin acceso directo: solo service_role via RPC'
);
select ok(
  not has_table_privilege('anon', 'app.notification_outbox', 'SELECT')
  and not has_table_privilege('authenticated', 'app.notification_outbox', 'INSERT'),
  'anon/authenticated sin privilegios sobre la cola'
);

insert into content.events (id, title, starts_at, capacity, published)
values ('50000000-0000-4000-8000-000000000001', 'Prueba de integraciones',
        now() + interval '2 days', 3, true);

select is(
  content.register_for_event(
    '50000000-0000-4000-8000-000000000001'::uuid,
    'Ana Perez', 'integraciones@example.com', true
  ) ->> 'status',
  'confirmed',
  'la inscripción confirma con cupo disponible'
);
select is(
  (select count(*) from app.notification_outbox
    where payload ->> 'event_id' = '50000000-0000-4000-8000-000000000001')::int,
  2,
  'una inscripción encola correo y CRM en la misma transacción'
);
select ok(
  (select array_agg(kind order by kind) from app.notification_outbox
    where payload ->> 'event_id' = '50000000-0000-4000-8000-000000000001')
  = array['crm_registration', 'seminar_confirmation']::text[],
  'los dos mensajes son de los tipos esperados'
);
select is(
  (select payload ->> 'status' from app.notification_outbox
    where kind = 'seminar_confirmation'
      and payload ->> 'event_id' = '50000000-0000-4000-8000-000000000001'),
  'confirmed',
  'el correo lleva el estado de la inscripción'
);
select is(
  (select payload ->> 'consent' from app.notification_outbox
    where kind = 'crm_registration'
      and payload ->> 'event_id' = '50000000-0000-4000-8000-000000000001'),
  'true',
  'el CRM recibe el consentimiento explícito'
);
select ok(
  not has_table_privilege('anon', 'app.crm_webhook_events', 'INSERT')
  and (select count(*) from pg_policies
       where schemaname = 'app' and tablename = 'crm_webhook_events')::int = 0,
  'webhook entrante sin acceso público'
);

select * from finish();
rollback;
