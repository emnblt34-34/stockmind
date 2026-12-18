-- YALNIZ scripts/local-db.ps1 tarafindan yeni yerel stockmind_dev DB'sinde.
-- Supabase migration dizinine alinmaz ve buluta uygulanmaz.
-- Gercek PostgreSQL rolleri + Auth FK sozlesmesi; Supabase Auth hizmeti degildir.
create role anon nologin nosuperuser nocreatedb nocreaterole;
create role authenticated nologin nosuperuser nocreatedb nocreaterole;
create role service_role nologin nosuperuser nocreatedb nocreaterole bypassrls;

create schema auth;
revoke all on schema auth from public, anon, authenticated, service_role;
create table auth.users (
  id uuid primary key,
  aud text,
  role text,
  email text unique
);
revoke all on table auth.users from public, anon, authenticated, service_role;
comment on table auth.users is
  'Yerel D3 FK/test sozlesmesi. Kimlik dogrulama, parola, JWT veya oturum hizmeti sunmaz.';

create schema stockmind_local;
revoke all on schema stockmind_local from public, anon, authenticated, service_role;
create table stockmind_local.environment (
  id boolean primary key default true check (id),
  project text not null check (project = 'stockmind-local-phase3'),
  created_at timestamptz not null default now()
);
insert into stockmind_local.environment (project) values ('stockmind-local-phase3');
create table stockmind_local.migrations (
  version text primary key,
  sha256 text not null,
  applied_at timestamptz not null default now()
);
revoke all on all tables in schema stockmind_local from public, anon, authenticated, service_role;
