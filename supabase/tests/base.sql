-- pgTAP: ejecutar con `supabase test db` o contra una imagen supabase/postgres.
select plan(11);

select has_schema('content', 'esquema content');
select has_schema('app', 'esquema app');
select has_schema('audit', 'esquema audit');
select has_schema('private', 'esquema private');
select has_table('audit', 'audit_log', 'tabla audit.audit_log');
select has_function('private', 'has_good_role', 'helper has_good_role');
select has_function('private', 'client_ids', 'helper client_ids');
select has_function('private', 'audit_insert', 'helper audit_insert');

select is(
  (select relrowsecurity from pg_class where oid = 'audit.audit_log'::regclass),
  true,
  'RLS activo en audit.audit_log'
);

select is(
  (select count(*) from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'audit' and c.relname = 'audit_log'
      and has_table_privilege('anon', c.oid, 'SELECT'))::int,
  0,
  'anon sin SELECT en auditoría'
);

select lives_ok(
  $$set request.jwt.claims = '{"role":"compliance","sub":"00000000-0000-0000-0000-000000000001"}';
    select private.has_good_role();$$,
  'rol compliance autorizado por el helper'
);

select finish();
