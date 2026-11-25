-- Sprint 7/S8 · Políticas RLS diferidas desde S2 para app.mandates y app.notifications.
-- Las tablas tienen RLS activo desde S2 pero sin política (denegar por defecto).
-- Ahora se añaden lectura por cliente/propietario y gestión completa para roles internos.

-- 01 · app.mandates: lectura del cliente titular, gestión de roles internos.
drop policy if exists mandates_client_read on app.mandates;
create policy mandates_client_read on app.mandates
for select to authenticated
using (client_id in (select private.client_ids()));

drop policy if exists mandates_staff_manage on app.mandates;
create policy mandates_staff_manage on app.mandates
for all to authenticated
using (private.has_good_role())
with check (private.has_good_role());

-- 02 · app.notifications: lectura del propietario, gestión de roles internos.
drop policy if exists notifications_client_read on app.notifications;
create policy notifications_client_read on app.notifications
for select to authenticated
using (user_id = auth.uid());

drop policy if exists notifications_staff_manage on app.notifications;
create policy notifications_staff_manage on app.notifications
for all to authenticated
using (private.has_good_role())
with check (private.has_good_role());

comment on table app.mandates is
  'Mandatos de gestión; lectura restringida al cliente titular y roles internos.';
comment on table app.notifications is
  'Notificaciones internas; lectura restringida al propietario y roles internos.';
