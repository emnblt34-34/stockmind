-- Better Auth UUID mode expects PostgreSQL to generate primary keys.
-- Separate migration: the already-applied identity schema/hash stays immutable.
alter table stockmind_auth."user" alter column id set default pg_catalog.gen_random_uuid();
alter table stockmind_auth.session alter column id set default pg_catalog.gen_random_uuid();
alter table stockmind_auth.account alter column id set default pg_catalog.gen_random_uuid();
alter table stockmind_auth.verification alter column id set default pg_catalog.gen_random_uuid();
alter table stockmind_auth."rateLimit" alter column id set default pg_catalog.gen_random_uuid();
