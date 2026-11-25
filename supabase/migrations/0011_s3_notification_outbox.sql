-- Sprint 3 · S3-08/S3-09: cola de envíos con reintentos (FR-X04).
-- INT-06 (SMTP) e INT-02 (CRM) se resuelven como adaptadores configurables:
-- la base encola; el proceso de envío marca sent/failed sin perder el evento.

create table if not exists app.notification_outbox (
  id              bigint generated always as identity primary key,
  kind            text not null
                  check (kind in ('seminar_confirmation', 'crm_registration')),
  recipient       text not null default '',
  subject         text,
  payload         jsonb not null default '{}'::jsonb,
  status          text not null default 'pending'
                  check (status in ('pending', 'sent', 'failed')),
  attempts        integer not null default 0 check (attempts >= 0),
  last_error      text,
  next_attempt_at timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  sent_at         timestamptz
);

create index if not exists notification_outbox_pending_idx
  on app.notification_outbox (status, next_attempt_at)
  where status = 'pending';

alter table app.notification_outbox enable row level security;
revoke all on app.notification_outbox from anon, authenticated;
grant all on app.notification_outbox to service_role;

-- La inscripción genera sus dos mensajes en la misma transacción: si la
-- escritura del registro falla, no queda correo ni CRM encolado.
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
  v_title text;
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

  select capacity, published, starts_at, title
    into v_capacity, v_published, v_starts_at, v_title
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

  insert into app.notification_outbox (kind, recipient, subject, payload)
  values
    ('seminar_confirmation', v_email,
     'Confirmación de inscripción: ' || v_title,
     jsonb_build_object('event_id', p_event_id, 'full_name', v_name,
                        'event_title', v_title, 'starts_at', v_starts_at,
                        'status', v_status)),
    ('crm_registration', '', null,
     jsonb_build_object('source', 'ORION_WEB', 'event_id', p_event_id,
                        'full_name', v_name, 'email', v_email,
                        'status', v_status, 'consent', true));

  return jsonb_build_object(
    'ok', true,
    'status', v_status,
    'message', case when v_status = 'confirmed'
      then 'Inscripción confirmada' else 'Lista de espera' end
  );
end
$$;

comment on table app.notification_outbox is
  'FR-X04: cola de correo (INT-06) y CRM (INT-02) con reintentos; sin acceso directo desde la web';
