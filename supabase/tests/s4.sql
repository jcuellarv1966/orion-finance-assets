-- Sprint 4 · intranet base: RLS de perfiles y gestor documental.
-- Ejecutar contra la BD del VPS con pgTAP instalado por 0008_s2_pgtap.sql.
begin;
select plan(10);

select has_table('app', 'documents', 'app.documents');
select has_column('app', 'documents', 'approved', 'columna approved');
select has_column('app', 'documents', 'approved_by', 'columna approved_by');
select has_column('app', 'documents', 'approved_at', 'columna approved_at');

select is(
  (select count(*) from pg_tables
    where schemaname = 'app' and tablename = 'profiles'
      and rowsecurity)::int,
  1,
  'RLS activo en app.profiles'
);
select is(
  (select count(*) from pg_policies
    where schemaname = 'app' and tablename = 'profiles'
      and policyname = 'profiles_read_self_or_internal')::int,
  1,
  'política profiles_read_self_or_internal'
);
select is(
  (select count(*) from pg_policies
    where schemaname = 'app' and tablename = 'documents')::int,
  1,
  'política de documentos heredada de S2'
);

select has_function('app', 'register_document',
  array['app.document_kind', 'text'], 'app.register_document');
select has_function('app', 'approve_document',
  array['uuid'], 'app.approve_document');

select ok(
  (select count(*) from pg_indexes
    where schemaname = 'app' and tablename = 'documents'
      and indexname = 'documents_path_version_key') = 1,
  'índice único de ruta y versión'
);

select * from finish();
rollback;
