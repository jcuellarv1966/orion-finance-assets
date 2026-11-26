-- Sprint 9 · invariantes de integraciones y gobernanza P-11 (Postgres vanilla).
do $$
begin
  assert exists (
    select 1 from pg_constraint
    where conrelid = 'app.notification_outbox'::regclass
      and conname = 'notification_outbox_kind_check'
      and pg_get_constraintdef(oid) like '%erp_sync%'
      and pg_get_constraintdef(oid) like '%sunat_invoice%'
  ), 'cola admite erp_sync y sunat_invoice';
  assert exists (
    select 1 from information_schema.columns
    where table_schema = 'app' and table_name = 'notification_outbox'
      and column_name = 'correlation_id'
  ), 'columna correlation_id';
  assert exists (
    select 1 from information_schema.columns
    where table_schema = 'app' and table_name = 'notification_outbox'
      and column_name = 'event_id'
  ), 'columna event_id';
  assert (
    select count(*) from pg_indexes
    where schemaname = 'app' and tablename = 'notification_outbox'
      and indexname in ('notification_outbox_correlation_idx', 'notification_outbox_event_idx')
  ) = 2, 'índices de correlación y evento';

  raise notice 'OK · S9 integraciones y P-11';
end $$;
