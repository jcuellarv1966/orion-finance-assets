-- Sprint 4 · SQL completo para aplicar en el VPS (Studio SQL o psql).
-- ARCHIVO: supabase/migrations/0013_s4_intranet.sql
-- Sprint 4 · S4-01/S4-05: intranet base (RLS de perfiles y gestor documental).
-- Las escrituras sensibles pasan por funciones SECURITY DEFINER con validación
-- en BD. RLS permanece activo; el claim app_role gobierna el acceso interno.

-- 01 · app.profiles: lectura del propio perfil y de los roles internos.
drop policy if exists profiles_read_self_or_internal on app.profiles;
create policy profiles_read_self_or_internal on app.profiles
for select to authenticated
using (id = auth.uid() or private.has_good_role());

-- 02 · Metadatos de aprobación del gestor documental (P-01 a P-04).
alter table app.documents add column if not exists approved boolean not null default false;
alter table app.documents add column if not exists approved_by uuid references app.profiles (id);
alter table app.documents add column if not exists approved_at timestamptz;

create unique index if not exists documents_path_version_key on app.documents (path, version);
create index if not exists documents_kind_created_idx on app.documents (kind, created_at desc);

-- 03 · Alta atómica de documentos: la versión se calcula con bloqueo de fila.
create or replace function app.register_document(
  p_kind app.document_kind,
  p_path text
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_path text := btrim(coalesce(p_path, ''));
  v_version integer;
  v_id uuid;
begin
  if v_owner is null then
    return jsonb_build_object('ok', false, 'error', 'unauthenticated');
  end if;
  if v_path = '' or length(v_path) > 512
     or v_path !~ '^[A-Za-z0-9._/-]+$'
     or v_path like '%..%' then
    return jsonb_build_object('ok', false, 'error', 'invalid_path');
  end if;

  perform 1 from app.documents where path = v_path for update;
  select coalesce(max(version), 0) + 1 into v_version
  from app.documents where path = v_path;

  insert into app.documents (owner_id, kind, path, version)
  values (v_owner, p_kind, v_path, v_version)
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id, 'version', v_version);
end $$;

-- 04 · Aprobación exclusiva de roles internos (defensa en profundidad).
create or replace function app.approve_document(p_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.has_good_role() then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  -- El aprobador debe tener perfil (FK approved_by). Se aprovisiona desde los
  -- claims del JWT verificado; la política de lectura de profiles ya está activa.
  insert into app.profiles (id, full_name, role)
  values (
    auth.uid(),
    coalesce(nullif(private.current_claims() ->> 'email', ''), 'Usuario ORIÓN'),
    case
      when private.current_claims() ->> 'app_role' in
        ('admin', 'compliance', 'operations', 'advisor')
        then private.current_claims() ->> 'app_role'
      else 'advisor'
    end
  )
  on conflict (id) do nothing;

  update app.documents
     set approved = true, approved_by = auth.uid(), approved_at = now()
   where id = p_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  return jsonb_build_object('ok', true, 'id', p_id);
end $$;

revoke all on function app.register_document(app.document_kind, text) from public;
revoke all on function app.approve_document(uuid) from public;
grant execute on function app.register_document(app.document_kind, text) to authenticated, service_role;
grant execute on function app.approve_document(uuid) to authenticated, service_role;

comment on column app.documents.approved is
  'Aprobación de Cumplimiento; solo roles internos vía app.approve_document.';
