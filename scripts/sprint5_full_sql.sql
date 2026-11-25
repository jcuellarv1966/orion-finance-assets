-- Sprint 5 · SQL completo para aplicar en el VPS.
-- ARCHIVO: supabase/migrations/0014_s5_kyc.sql
-- Sprint 5 · S5-01/S5-05: flujo KYC/PLAFT (UC-03/UC-04, P-02).
-- Las escrituras pasan por SECURITY DEFINER con validación en BD; RLS sigue
-- activo y el claim app_role/aal gobierna el acceso interno.

-- 01 · Alta de expediente con evidencia DJ versionada (app.register_document).
create or replace function app.submit_kyc(
  p_client_id uuid,
  p_dj_patrimony numeric,
  p_dj_date date,
  p_dj_path text default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_kyc_id uuid;
  v_doc jsonb;
begin
  if v_owner is null then
    return jsonb_build_object('ok', false, 'error', 'unauthenticated');
  end if;
  if not private.has_good_role() then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if p_client_id is null or not exists (select 1 from app.clients where id = p_client_id) then
    return jsonb_build_object('ok', false, 'error', 'invalid_client');
  end if;
  if p_dj_patrimony is null or p_dj_patrimony < 0 then
    return jsonb_build_object('ok', false, 'error', 'invalid_patrimony');
  end if;
  if p_dj_date is null or p_dj_date > current_date then
    return jsonb_build_object('ok', false, 'error', 'invalid_date');
  end if;

  if p_dj_path is not null and btrim(p_dj_path) <> '' then
    v_doc := app.register_document('dj_patrimony'::app.document_kind, p_dj_path);
    if coalesce((v_doc ->> 'ok')::boolean, false) is not true then
      return jsonb_build_object('ok', false, 'error', 'invalid_path');
    end if;
  end if;

  insert into app.kyc_records (client_id, dj_patrimony, dj_date, status, submitted_by)
  values (p_client_id, p_dj_patrimony, p_dj_date, 'pending', v_owner)
  returning id into v_kyc_id;

  update app.clients set kyc_status = 'pending' where id = p_client_id;

  return jsonb_build_object(
    'ok', true, 'id', v_kyc_id, 'client_id', p_client_id, 'dj_document', v_doc
  );
end $$;

-- 02 · Aprobación o rechazo: aal2, aprobador distinto y evidencia GAFI/OFAC.
create or replace function app.review_kyc(
  p_kyc_id uuid,
  p_approve boolean,
  p_gafi boolean default false,
  p_ofac boolean default false,
  p_reason text default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_claims jsonb := private.current_claims();
  v_client_id uuid;
  v_submitted_by uuid;
  v_dj_date date;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'unauthenticated');
  end if;
  if not private.has_good_role() then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if coalesce(v_claims ->> 'aal', '') <> 'aal2' then
    return jsonb_build_object('ok', false, 'error', 'mfa_required');
  end if;

  select client_id, submitted_by, dj_date into v_client_id, v_submitted_by, v_dj_date
  from app.kyc_records where id = p_kyc_id for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if v_submitted_by = auth.uid() then
    return jsonb_build_object('ok', false, 'error', 'same_reviewer');
  end if;

  if p_approve then
    if not (coalesce(p_gafi, false) and coalesce(p_ofac, false)) then
      return jsonb_build_object('ok', false, 'error', 'missing_lists');
    end if;
    if v_dj_date is null or v_dj_date < current_date - interval '30 days' then
      return jsonb_build_object('ok', false, 'error', 'stale_dj');
    end if;

    update app.kyc_records
       set status = 'approved', gafi_checked = true, ofac_checked = true,
           approved_by = auth.uid(), approved_at = now(), rejection_reason = null
     where id = p_kyc_id;
    update app.clients set kyc_status = 'approved' where id = v_client_id;
    return jsonb_build_object('ok', true, 'id', p_kyc_id, 'status', 'approved');
  end if;

  if p_reason is null or btrim(p_reason) = '' then
    return jsonb_build_object('ok', false, 'error', 'reason_required');
  end if;

  update app.kyc_records
     set status = 'rejected', gafi_checked = coalesce(p_gafi, false),
         ofac_checked = coalesce(p_ofac, false), rejection_reason = btrim(p_reason),
         approved_by = null, approved_at = null
   where id = p_kyc_id;
  update app.clients set kyc_status = 'rejected' where id = v_client_id;
  return jsonb_build_object('ok', true, 'id', p_kyc_id, 'status', 'rejected');
end $$;

revoke all on function app.submit_kyc(uuid, numeric, date, text) from public;
revoke all on function app.review_kyc(uuid, boolean, boolean, boolean, text) from public;
grant execute on function app.submit_kyc(uuid, numeric, date, text) to authenticated, service_role;
grant execute on function app.review_kyc(uuid, boolean, boolean, boolean, text) to authenticated, service_role;

comment on function app.submit_kyc is 'UC-03 · alta KYC con DJ patrimonio y evidencia versionada';
comment on function app.review_kyc is 'UC-04 · aprobación/rechazo con aal2, listas y aprobador distinto';
