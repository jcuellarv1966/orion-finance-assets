-- Stub mínimo del esquema auth para Postgres vanilla usado por local-db.sh.
-- En Supabase autoalojado el esquema auth y auth.uid() ya existen; este archivo
-- solo hace posibles las migraciones y pruebas locales sin Docker.
create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text
);

create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
