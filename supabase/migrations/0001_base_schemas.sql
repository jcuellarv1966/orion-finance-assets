-- Sprint 0 · Esquemas base y saneamiento de permisos.
create schema if not exists content;      -- web pública
create schema if not exists app;          -- operación y clientes
create schema if not exists audit;        -- traza inmutable
create schema if not exists private;      -- funciones de apoyo a RLS

revoke all on schema content, app, audit, private from public, anon, authenticated;
grant usage on schema content, app, audit to anon, authenticated;
grant usage on schema private to authenticated;

comment on schema content is 'Contenido público: solo lectura de filas publicadas';
comment on schema app is 'Operación, clientes y cumplimiento: acceso por RLS';
comment on schema audit is 'Auditoría inmutable: solo lectura para roles internos';
comment on schema private is 'Funciones security definer de apoyo a RLS';
