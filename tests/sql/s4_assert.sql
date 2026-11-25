-- Sprint 4 · invariantes del gestor documental y de perfiles (Postgres vanilla).
do $$
begin
  assert (select relrowsecurity from pg_class where oid = 'app.profiles'::regclass),
    'RLS activo en app.profiles';
  assert exists (
    select 1 from pg_policies
    where schemaname = 'app' and tablename = 'profiles'
      and policyname = 'profiles_read_self_or_internal'
  ), 'política profiles_read_self_or_internal';
  assert exists (
    select 1 from information_schema.columns
    where table_schema = 'app' and table_name = 'documents' and column_name = 'approved'
  ), 'columna approved';
  assert exists (
    select 1 from information_schema.columns
    where table_schema = 'app' and table_name = 'documents' and column_name = 'approved_by'
  ), 'columna approved_by';
  assert exists (
    select 1 from information_schema.columns
    where table_schema = 'app' and table_name = 'documents' and column_name = 'approved_at'
  ), 'columna approved_at';
  assert exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app' and p.proname = 'register_document'
  ), 'función app.register_document';
  assert exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app' and p.proname = 'approve_document'
  ), 'función app.approve_document';
  assert exists (
    select 1 from pg_indexes
    where schemaname = 'app' and tablename = 'documents'
      and indexname = 'documents_path_version_key'
  ), 'índice único de ruta y versión';

  raise notice 'OK · S4 perfiles y gestor documental';
end $$;
