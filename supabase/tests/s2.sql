-- Sprint 2 · pgTAP sobre el modelo de datos seguro.
-- Ejecutar contra la BD del VPS (pgTAP instalado por 0008_s2_pgtap.sql).
begin;
select plan(24);

-- 13 tablas del modelo (audit.audit_log ya venía de S0).
select has_table('content', 'pages', 'content.pages');
select has_table('content', 'events', 'content.events');
select has_table('content', 'assets', 'content.assets');
select has_table('app', 'profiles', 'app.profiles');
select has_table('app', 'clients', 'app.clients');
select has_table('app', 'kyc_records', 'app.kyc_records');
select has_table('app', 'mandates', 'app.mandates');
select has_table('app', 'orders', 'app.orders');
select has_table('app', 'positions', 'app.positions');
select has_table('app', 'pagares', 'app.pagares');
select has_table('app', 'documents', 'app.documents');
select has_table('app', 'notifications', 'app.notifications');
select has_table('audit', 'audit_log', 'audit.audit_log');

-- 5 vistas con security_invoker.
select has_view('content', 'vw_public_pages', 'content.vw_public_pages');
select has_view('app', 'vw_client_summary', 'app.vw_client_summary');
select has_view('app', 'vw_pending_kyc', 'app.vw_pending_kyc');
select has_view('app', 'vw_daily_reconciliation', 'app.vw_daily_reconciliation');
select has_view('app', 'vw_pagare_maturity', 'app.vw_pagare_maturity');

-- RLS activo en las 13 tablas de S2 (S3 añade content.event_registrations).
select is(
  (select count(*) from pg_tables
   where (schemaname, tablename) in (
       ('content','pages'), ('content','events'), ('content','assets'),
       ('app','profiles'), ('app','clients'), ('app','kyc_records'),
       ('app','mandates'), ('app','orders'), ('app','positions'),
       ('app','pagares'), ('app','documents'), ('app','notifications'),
       ('audit','audit_log'))
     and rowsecurity)::int,
  13,
  'RLS activo en las 13 tablas de S2'
);

-- S2 desplegó 10 reglas; S4 añade profiles_read_self_or_internal.
select cmp_ok(
  (select count(*) from pg_policies
   where schemaname in ('content', 'app', 'audit'))::int,
  '>=',
  10,
  'al menos 10 reglas RLS desplegadas'
);

-- Las 5 vistas evalúan permisos del llamador.
select is(
  (select count(*) from pg_class c
   join pg_namespace n on n.oid = c.relnamespace
   where c.relkind = 'v'
     and n.nspname in ('content', 'app')
     and c.relname in ('vw_public_pages', 'vw_client_summary', 'vw_pending_kyc',
                       'vw_daily_reconciliation', 'vw_pagare_maturity')
     and c.reloptions @> array['security_invoker=true'])::int,
  5,
  '5 vistas con security_invoker = true'
);

-- Retención PDT 0617 del 5% calculada por la base de datos.
select is(
  (select attgenerated::text from pg_attribute
   where attrelid = 'app.pagares'::regclass and attname = 'withholding'),
  's',
  'withholding es columna generada (5% sobre principal)'
);

-- Los claims funcionales del hook gobiernan el helper de RLS.
select is(
  (select private.has_good_role()
   from (select set_config('request.jwt.claims',
         '{"role":"authenticated","app_role":"compliance"}', true)) x),
  true,
  'app_role compliance autoriza RLS'
);
select is(
  (select private.has_good_role()
   from (select set_config('request.jwt.claims',
         '{"role":"authenticated","app_role":"client"}', true)) x),
  false,
  'app_role client no autoriza RLS interno'
);

select * from finish();
rollback;
