-- Sprint 3 · UC-02 / P-02: inscripción a seminarios y control de aforo (S3-07).
-- El visitante nunca escribe directamente en la tabla: un Route Handler del
-- servidor invoca content.register_for_event con la clave de servicio.

create table if not exists content.event_registrations (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references content.events (id) on delete cascade,
  full_name  text not null,
  email      text not null,
  consent    boolean not null default false,
  status     text not null default 'confirmed'
             check (status in ('confirmed', 'waitlist', 'cancelled')),
  created_at timestamptz not null default now(),
  constraint event_reg_full_name check (char_length(btrim(full_name)) between 2 and 120),
  constraint event_reg_email check (
    email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  ),
  constraint event_reg_consent check (consent)
);

create index if not exists event_registrations_event_status_idx
  on content.event_registrations (event_id, status);
create unique index if not exists event_registrations_event_email_uidx
  on content.event_registrations (event_id, lower(email));

alter table content.event_registrations enable row level security;

-- Sin política: anon y authenticated no leen ni escriben la tabla directamente.
revoke all on content.event_registrations from anon, authenticated;
grant all on content.event_registrations to service_role;

-- Inscripción atómica: bloquea el evento, cuenta confirmados y decide entre
-- 'confirmed' y 'waitlist'. SECURITY DEFINER con search_path vacío.
create or replace function content.register_for_event(
  p_event_id uuid,
  p_full_name text,
  p_email text,
  p_consent boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_capacity integer;
  v_published boolean;
  v_starts_at timestamptz;
  v_confirmed integer;
  v_status text;
  v_email text := lower(btrim(p_email));
  v_name text := btrim(p_full_name);
begin
  if p_consent is not true then
    return jsonb_build_object('ok', false, 'error', 'consent_required');
  end if;
  if v_name is null or char_length(v_name) < 2 or char_length(v_name) > 120 then
    return jsonb_build_object('ok', false, 'error', 'invalid_name');
  end if;
  if v_email is null or v_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    return jsonb_build_object('ok', false, 'error', 'invalid_email');
  end if;

  select capacity, published, starts_at
    into v_capacity, v_published, v_starts_at
  from content.events
  where id = p_event_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'event_not_found');
  end if;
  if not v_published or v_starts_at <= now() then
    return jsonb_build_object('ok', false, 'error', 'event_not_open');
  end if;

  select count(*) into v_confirmed
  from content.event_registrations
  where event_id = p_event_id and status = 'confirmed';

  v_status := case when v_confirmed < v_capacity then 'confirmed' else 'waitlist' end;

  insert into content.event_registrations (event_id, full_name, email, consent, status)
  values (p_event_id, v_name, v_email, true, v_status)
  on conflict (event_id, lower(email)) do nothing
  returning status into v_status;

  if v_status is null then
    return jsonb_build_object('ok', false, 'error', 'already_registered');
  end if;

  return jsonb_build_object(
    'ok', true,
    'status', v_status,
    'message', case when v_status = 'confirmed'
      then 'Inscripción confirmada' else 'Lista de espera' end
  );
end
$$;

-- Cupos disponibles para la agenda pública. Solo expone agregados, nunca
-- nombres ni correos de los inscritos.
create or replace function content.event_availability(p_event_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'capacity', e.capacity,
    'confirmed', (
      select count(*) from content.event_registrations r
      where r.event_id = e.id and r.status = 'confirmed'
    ),
    'waitlist', (
      select count(*) from content.event_registrations r
      where r.event_id = e.id and r.status = 'waitlist'
    ),
    'is_open', e.published and e.starts_at > now()
  )
  from content.events e
  where e.id = p_event_id;
$$;

revoke all on function content.register_for_event(uuid, text, text, boolean) from public;
revoke all on function content.event_availability(uuid) from public;
grant execute on function content.register_for_event(uuid, text, text, boolean)
  to service_role, anon, authenticated;
grant execute on function content.event_availability(uuid)
  to service_role, anon, authenticated;

comment on table content.event_registrations is
  'UC-02: solo nombre, correo y consentimiento; sin datos patrimoniales. Cupo controlado por content.register_for_event';
