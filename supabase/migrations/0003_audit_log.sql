-- Sprint 0 · Tabla de auditoría y helper de escritura para futuras tablas.
create table if not exists audit.audit_log (
  id             bigint generated always as identity primary key,
  actor          text not null,
  action         text not null,
  entity         text not null,
  entity_id      text,
  ip             inet,
  occurred_at    timestamptz not null default now(),
  correlation_id text
);

create index if not exists audit_log_occurred_at_idx on audit.audit_log (occurred_at desc);
create index if not exists audit_log_correlation_idx on audit.audit_log (correlation_id);

create or replace function private.audit_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claims jsonb := private.current_claims();
  v_headers jsonb := coalesce(
    nullif(current_setting('request.headers', true), '')::jsonb,
    '{}'::jsonb
  );
begin
  insert into audit.audit_log (actor, action, entity, entity_id, ip, correlation_id)
  values (
    coalesce(v_claims ->> 'sub', session_user),
    tg_op,
    tg_table_schema || '.' || tg_table_name,
    case when tg_op = 'DELETE' then to_jsonb(old) ->> 'id'
         else to_jsonb(new) ->> 'id' end,
    nullif(split_part(coalesce(v_headers ->> 'x-forwarded-for', ''), ',', 1), '')::inet,
    nullif(v_headers ->> 'x-correlation-id', '')
  );
  return coalesce(new, old);
end;
$$;

alter table audit.audit_log enable row level security;
revoke all on audit.audit_log from anon, authenticated;
grant select on audit.audit_log to authenticated;

drop policy if exists audit_log_read_internal on audit.audit_log;
create policy audit_log_read_internal on audit.audit_log
for select to authenticated
using (private.has_good_role());

revoke all on function private.audit_insert() from public, anon;
grant execute on function private.audit_insert() to authenticated;
