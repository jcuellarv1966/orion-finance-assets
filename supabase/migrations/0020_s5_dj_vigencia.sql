-- Auditoría S0–S8 · Refuerzo de la regla DJ vigente (UC-04, P-02).
-- La constraint kyc_approval_complete verificaba listas GAFI/OFAC y approved_at,
-- pero no la antigüedad de la DJ: el límite de 30 días solo vivía en la RPC
-- app.review_kyc. current_date es STABLE, por lo que no debe usarse en un CHECK;
-- se refuerza con un trigger de defensa en profundidad.

create or replace function app.verificar_dj_vigente_kyc()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'approved'
     and (new.dj_date is null
          or new.dj_date < (current_date - interval '30 days')::date) then
    raise exception 'DJ no vigente: debe tener como máximo 30 días'
      using errcode = '23514',
            detail = 'dj_date=' || coalesce(new.dj_date::text, 'null');
  end if;
  return new;
end $$;

drop trigger if exists kyc_dj_vigente on app.kyc_records;
create trigger kyc_dj_vigente
  before insert or update of status, dj_date on app.kyc_records
  for each row execute function app.verificar_dj_vigente_kyc();

comment on function app.verificar_dj_vigente_kyc() is
  'UC-04 · bloquea aprobaciones con DJ anterior a 30 días (defensa en profundidad)';
