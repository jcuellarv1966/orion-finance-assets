-- Sprint 3 · Contenido mínimo para que las rutas públicas tengan datos reales.
-- Idempotente: repetir la migración no duplica páginas ni eventos.

insert into content.pages (id, slug, title, body, published_at) values
  ('10000000-0000-4000-8000-000000000001', 'inicio',
   'ORIÓN · Gestión de Inversiones y Patrimonio',
   'Somos una firma de gestión de inversiones y patrimonio con sede en Nuevo Chimbote. Trabajamos con disciplina, transparencia y una visión de largo plazo.',
   now()),
  ('10000000-0000-4000-8000-000000000002', 'institucional',
   'Institucional',
   'ORIÓN ofrece gestión profesional de carteras, cumplimiento normativo y acompañamiento patrimonial a clientes individuales e institucionales. Nuestro objeto social es la administración de inversiones con criterios de riesgo verificables.',
   now()),
  ('10000000-0000-4000-8000-000000000003', 'educacion',
   'Educación financiera',
   'Publicamos material educativo sobre mercados, ahorro y glosario financiero. El contenido es revisado por Cumplimiento y no constituye recomendación de inversión.',
   now()),
  ('10000000-0000-4000-8000-000000000004', 'legal/aviso',
   'Aviso legal',
   'Este sitio es de uso informativo. La información publicada no constituye oferta, invitación ni recomendación para invertir. Última actualización: 24 de noviembre de 2026.',
   now()),
  ('10000000-0000-4000-8000-000000000005', 'legal/privacidad',
   'Política de privacidad',
   'Solo solicitamos nombre y correo para inscripciones a seminarios. No se recogen datos patrimoniales en la web pública. Los datos se usan exclusivamente para enviar la confirmación del evento.',
   now()),
  ('10000000-0000-4000-8000-000000000006', 'legal/reclamaciones',
   'Libro de reclamaciones',
   'Las reclamaciones se atienden por el canal institucional habilitado en la sede de Nuevo Chimbote. Plazo de respuesta: 15 días hábiles.',
   now())
on conflict (slug) do update
set title = excluded.title, body = excluded.body, published_at = coalesce(pages.published_at, excluded.published_at);

insert into content.events (id, title, starts_at, capacity, published) values
  ('20000000-0000-4000-8000-000000000001',
   'Mercados, ahorro y gestión de riesgo',
   now() + interval '7 days', 2, true)
on conflict (id) do update
set title = excluded.title, starts_at = excluded.starts_at,
    capacity = excluded.capacity, published = excluded.published;
