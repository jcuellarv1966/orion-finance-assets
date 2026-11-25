-- Auditoría S1-S8 · Corrección: eliminar política redundante de mandatos.
-- 0016 creó mandates_read_scoped (FOR ALL con client_ids) y 0017 añadió
-- mandates_client_read (SELECT) y mandates_staff_manage (ALL solo roles internos).
-- Las políticas se combinan con OR: la antigua permitiría a un cliente
-- actualizar o borrar sus mandatos. Se elimina para dejar solo el diseño de 0017.

drop policy if exists mandates_read_scoped on app.mandates;

comment on table app.mandates is
  'Mandatos de gestión: lectura del cliente titular, gestión exclusiva de roles internos.';
