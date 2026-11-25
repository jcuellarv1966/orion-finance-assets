-- Sprint 2 · 10 reglas RLS (9 nuevas + audit_log_read_internal de S0).
-- Las policies usan los claims app_role/client_id inyectados por el hook de
-- GoTrue; private.has_good_role() ya los lee desde 0004_auth_claims.sql.

-- 01 · contenido público: páginas publicadas
drop policy if exists pages_read_published on content.pages;
create policy pages_read_published on content.pages
for select to anon, authenticated
using (published_at is not null and published_at <= now());

-- 02 · contenido público: seminarios publicados
drop policy if exists events_read_published on content.events;
create policy events_read_published on content.events
for select to anon, authenticated
using (published);

-- 03 · contenido público: activos publicados
drop policy if exists assets_read_published on content.assets;
create policy assets_read_published on content.assets
for select to anon, authenticated
using (published);

-- 04 · clientes: el advisor, los roles internos y el propio cliente
drop policy if exists clients_full_access on app.clients;
create policy clients_full_access on app.clients
for all to authenticated
using (
  advisor_id = auth.uid()
  or private.has_good_role()
  or id in (select private.client_ids())
)
with check (private.has_good_role() or advisor_id = auth.uid());

-- 05 · KYC: lectura del interesado, gestión exclusiva de roles internos
drop policy if exists kyc_records_staff_manage on app.kyc_records;
create policy kyc_records_staff_manage on app.kyc_records
for all to authenticated
using (private.has_good_role() or client_id in (select private.client_ids()))
with check (private.has_good_role());

-- 06 · órdenes: límite de notional y aprobador distinto del operador
drop policy if exists orders_select_insert on app.orders;
create policy orders_select_insert on app.orders
for all to authenticated
using (private.has_good_role() or client_id in (select private.client_ids()))
with check (
  notional <= 1000000
  and (created_by is null or created_by = auth.uid())
  and (approver_id is null or approver_id <> created_by)
  and (private.has_good_role() or client_id in (select private.client_ids()))
);

-- 07 · posiciones: solo los clientes autorizados
drop policy if exists positions_select_scoped on app.positions;
create policy positions_select_scoped on app.positions
for select to authenticated
using (private.has_good_role() or client_id in (select private.client_ids()));

-- 08 · pagarés: solo el suscriptor y roles internos
drop policy if exists pagares_select_scoped on app.pagares;
create policy pagares_select_scoped on app.pagares
for select to authenticated
using (private.has_good_role() or subscriber_id in (select private.client_ids()));

-- 09 · documentos: propietario o roles internos
drop policy if exists documents_full_access on app.documents;
create policy documents_full_access on app.documents
for all to authenticated
using (owner_id = auth.uid() or private.has_good_role())
with check (owner_id = auth.uid() or private.has_good_role());

-- 10 · auditoría: la política de S0 se recrea de forma idempotente.
drop policy if exists audit_log_read_internal on audit.audit_log;
create policy audit_log_read_internal on audit.audit_log
for select to authenticated
using (private.has_good_role());

-- Las tablas profiles, mandates y notifications permanecen con RLS activo y
-- sin política: el acceso por defecto es denegar. Sus reglas se definen en los
-- sprints que activan esas pantallas (S4, S7 y S9).
