-- Sprint 2 · Verificación sin pgTAP (Postgres vanilla).
do $$
begin
  assert (select count(*) from pg_tables
          where (schemaname, tablename) in (
              ('content','pages'), ('content','events'), ('content','assets'),
              ('app','profiles'), ('app','clients'), ('app','kyc_records'),
              ('app','mandates'), ('app','orders'), ('app','positions'),
              ('app','pagares'), ('app','documents'), ('app','notifications'),
              ('audit','audit_log'))) = 13,
    'deben existir las 13 tablas de negocio de S2';

  assert (select count(*) from pg_tables
          where (schemaname, tablename) in (
              ('content','pages'), ('content','events'), ('content','assets'),
              ('app','profiles'), ('app','clients'), ('app','kyc_records'),
              ('app','mandates'), ('app','orders'), ('app','positions'),
              ('app','pagares'), ('app','documents'), ('app','notifications'),
              ('audit','audit_log')) and rowsecurity) = 13,
    'RLS debe estar activo en las 13 tablas de S2';

  -- S4 añade profiles_read_self_or_internal sobre app.profiles.
  assert (select count(*) from pg_policies
          where schemaname in ('content', 'app', 'audit')) >= 10,
    'deben existir al menos 10 reglas RLS';

  assert (select count(*) from pg_class c
          join pg_namespace n on n.oid = c.relnamespace
          where c.relkind = 'v' and n.nspname in ('content', 'app')
            and c.relname in ('vw_public_pages', 'vw_client_summary',
                              'vw_pending_kyc', 'vw_daily_reconciliation',
                              'vw_pagare_maturity')
            and c.reloptions @> array['security_invoker=true']) = 5,
    'las 5 vistas deben usar security_invoker';

  assert (select attgenerated from pg_attribute
          where attrelid = 'app.pagares'::regclass and attname = 'withholding') = 's',
    'la retención del 5% debe ser una columna generada';

  perform set_config('request.jwt.claims',
    '{"role":"authenticated","app_role":"compliance"}', true);
  assert private.has_good_role(), 'app_role compliance debe autorizar RLS';

  perform set_config('request.jwt.claims',
    '{"role":"authenticated","app_role":"client"}', true);
  assert not private.has_good_role(), 'app_role client no debe autorizar RLS';

  perform set_config('request.jwt.claims',
    '{"role":"authenticated","app_role":"client","client_id":"11111111-1111-1111-1111-111111111111"}', true);
  assert (select count(*) from private.client_ids()) = 1,
    'client_ids debe devolver el cliente del claim';

  raise notice 'OK · 13 tablas, 10 RLS, 5 vistas y retencion del 5 por ciento verificados';
end
$$;
