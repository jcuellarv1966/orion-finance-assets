-- S11-05 · Registro de migraciones aplicadas (idempotente).
create schema if not exists audit;
create table if not exists audit.migration_registry (
  filename text primary key,
  applied_at timestamptz not null default now(),
  sha256 text not null,
  applied_by text not null default current_user
);

insert into audit.migration_registry (filename, sha256) values ('0000_roles.sql', 'af59d2be65dc1066c79e7003308998e8d42982037e05ccfc12b910fe656714b7') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0001_base_schemas.sql', 'd0be4527cdec9697c5c6f0dcd565304f7fbfcc945af93566ac22d2c4086c3db4') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0002_rls_helpers.sql', '97af0ea8f9215884c844c2631168a27a0a29d8da95500e3adcfa5720ffb94d45') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0003_audit_log.sql', 'a1f6b2c543660e4cf9b3eed86451e087f4e3b379285fcf71d40b4bb8fd4542ff') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0004_auth_claims.sql', '4f97a9cfba72eaab7aef89a92c4aea8a6a3c1b9cda67fe807538377aee4a541f') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0005_s2_business_tables.sql', '495759e9f78408b574ad2b9aa005a66e59aa262748c95e4ef217f9a298a172b4') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0006_s2_rls_policies.sql', 'cbf4d6a248227471fdfae94512a228d5130b6df6877d32304205f4fd048477a9') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0007_s2_views.sql', '9f12927405b636d0d4b784fe720b940ae586793a2a04bc518df00f876280622c') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0008_s2_pgtap.sql', '4029a8caf9cbb5aa388c85d33e39542119cec308a141701d19dd97ed1425fee7') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0009_s3_seminar_registrations.sql', 'b90ef4158dad8df08ee8e4c1756aca284c98eec3981ba7b926417b1ca6c5333b') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0010_s3_content_seed.sql', '05353cf6743b1a66fdce82d6458ef0deeddea81b9e2c1e5f9d78ebbffa64d6f5') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0011_s3_notification_outbox.sql', '68c8ab60886fb9749a455f95ea7ddd5b8ddd680e0fca627a6dd1bc1f3532850e') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0012_s3_crm_webhook.sql', '70f15b69fb6889c3fb0aac8a7775de0920639c4301d5ead329dcd13d7463d20f') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0013_s4_intranet.sql', 'ef2ecf01e7d3c8a5149662598cd09b35a058248e8a4b84a75c5d76a93751f29f') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0014_s5_kyc.sql', 'b85e2897a9b6aef2bfa02ac55492f189fed5ffdd78d84b96a98ea323f15c5824') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0015_s6_pms.sql', '3d4252fa77de490e76828f2d23bc4a227302d157acde704da628780ea58ba0d7') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0016_s7_extranet.sql', 'd3dcc30ae4020baa9499d4a8276e7561ec51d9a54478a4b7ffd699b8f33fcd15') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0017_s7_s8_rls_mandates_notifications.sql', 'bd4a6618dba39a578a8bfc65aa5ce7221e29b9a051f6e1fd9de4eb27fb9cf5da') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0018_s8_support_tickets.sql', '541de758915cae7a9a2a5865dc91b74b1c41ce275b0c2fc69344ba997fdff6dd') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0019_audit_drop_mandates_read_scoped.sql', '06fff3276339c07f6b050739bafe4e88a93c9818c5362b0b61fbf4eb34a7798b') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0020_s5_dj_vigencia.sql', 'bebadda443b84c93c7a6ce022d69fc2989c0dc5327b2c0412a3caab30623afd3') on conflict (filename) do nothing;
insert into audit.migration_registry (filename, sha256) values ('0021_s9_integrations.sql', 'ad5b0466b6ff699efa3bd1dd24b0c8b030f4234f2ff7b351978bdb1904d6a0ff') on conflict (filename) do nothing;

select count(*) as registradas from audit.migration_registry;