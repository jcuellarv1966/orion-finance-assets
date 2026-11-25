-- Verificación sin dependencia de pgTAP: apta para Postgres vanilla en local.
do $$
begin
  assert (select count(*) from pg_namespace where nspname in ('content','app','audit','private')) = 4,
    'faltan esquemas base';

  assert (select relrowsecurity from pg_class where oid = 'audit.audit_log'::regclass),
    'RLS no activo en audit.audit_log';

  assert not has_table_privilege('anon', 'audit.audit_log', 'SELECT'),
    'anon no debe leer auditoría';
  assert has_table_privilege('authenticated', 'audit.audit_log', 'SELECT'),
    'authenticated debe tener grant SELECT en auditoría';

  perform set_config('request.jwt.claims', '{"role":"compliance","sub":"00000000-0000-0000-0000-000000000001"}', true);
  assert private.has_good_role(), 'el helper debe autorizar el rol compliance';

  perform set_config('request.jwt.claims', '{"role":"client"}', true);
  assert not private.has_good_role(), 'el rol client no debe ser autorizado';

  perform set_config('request.jwt.claims', '{"role":"authenticated","app_role":"compliance","client_id":"11111111-1111-1111-1111-111111111111"}', true);
  assert private.has_good_role(), 'app_role compliance debe autorizar aunque role sea authenticated';
  assert private.current_app_role() = 'compliance', 'current_app_role debe devolver el rol funcional';

  perform set_config('request.jwt.claims', '{"client_id":"11111111-1111-1111-1111-111111111111"}', true);
  assert (select count(*) from private.client_ids()) = 1, 'client_ids debe devolver un cliente';

  raise notice 'OK · esquemas, RLS, grants y helpers de identidad verificados';
end
$$;
