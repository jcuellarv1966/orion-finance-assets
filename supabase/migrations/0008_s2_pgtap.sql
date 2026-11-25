-- Sprint 2 · Framework de pruebas SQL. pgTAP es trusted y relocatable en este
-- stack, por lo que puede crearse con el rol postgres de pg-meta.
do $$
begin
  create extension if not exists pgtap;
exception when others then
  raise notice 'pgTAP no disponible en esta instalación: %', sqlerrm;
end
$$;
