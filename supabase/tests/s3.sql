-- Sprint 3 · UC-02: inscripción a seminarios, aforo y contenido público.
-- Ejecutar contra la BD del VPS con pgTAP instalado por 0008_s2_pgtap.sql.
begin;
select plan(13);

select has_table('content', 'event_registrations', 'content.event_registrations');
select has_function('content', 'register_for_event',
  array['uuid', 'text', 'text', 'boolean'], 'content.register_for_event');
select has_function('content', 'event_availability',
  array['uuid'], 'content.event_availability');

select is(
  (select count(*) from pg_tables
   where schemaname = 'content' and tablename = 'event_registrations'
     and rowsecurity)::int,
  1,
  'RLS activo en content.event_registrations'
);
select is(
  (select count(*) from pg_policies
   where schemaname = 'content' and tablename = 'event_registrations')::int,
  0,
  'sin acceso directo: solo se escribe via content.register_for_event'
);

select ok((select count(*) from content.pages) >= 6, 'contenido semilla de paginas publicas');
select ok((select count(*) from content.events) >= 1, 'evento semilla publicado');

-- Reglas de negocio de UC-02: consentimiento y formato de correo.
select is(
  content.register_for_event(
    '20000000-0000-4000-8000-000000000001'::uuid, 'Ana Perez', 'ana@example.com', false
  ) ->> 'error',
  'consent_required',
  'sin consentimiento no se puede enviar'
);
select is(
  content.register_for_event(
    '20000000-0000-4000-8000-000000000001'::uuid, 'Ana Perez', 'correo-malformado', true
  ) ->> 'error',
  'invalid_email',
  'correo invalido rechazado'
);

-- Aforo controlado: primer confirmado, segundo en lista de espera.
insert into content.events (id, title, starts_at, capacity, published)
values ('30000000-0000-4000-8000-000000000001', 'Prueba de aforo',
        now() + interval '1 day', 1, true);

select is(
  content.register_for_event(
    '30000000-0000-4000-8000-000000000001'::uuid, 'Ana Perez', 'ana@example.com', true
  ) ->> 'status',
  'confirmed',
  'primer inscrito queda confirmado'
);
select is(
  content.register_for_event(
    '30000000-0000-4000-8000-000000000001'::uuid, 'Beto Ruiz', 'beto@example.com', true
  ) ->> 'status',
  'waitlist',
  'sin cupo pasa a lista de espera'
);
select is(
  content.event_availability('30000000-0000-4000-8000-000000000001'::uuid) ->> 'confirmed',
  '1',
  'disponibilidad cuenta solo confirmados'
);
select is(
  content.register_for_event(
    '30000000-0000-4000-8000-000000000001'::uuid, 'Ana Perez', 'ANA@example.com', true
  ) ->> 'error',
  'already_registered',
  'correo duplicado no se registra dos veces'
);

select * from finish();
rollback;
