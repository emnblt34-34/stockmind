-- Local only. Better Auth 1.7.30 core schema, UUID IDs, PostgreSQL 17.12.
-- Trusted setup records the hash; this file is never applied to Supabase.
create role stockmind_auth login nosuperuser nocreatedb nocreaterole nobypassrls;
create role stockmind_app login nosuperuser nocreatedb nocreaterole nobypassrls;
create schema stockmind_auth;
revoke all on schema stockmind_auth from public, anon, authenticated, service_role, stockmind_app;
revoke create on schema public from public;
revoke create on database stockmind_dev from public;
grant usage on schema stockmind_auth to stockmind_auth;
grant connect on database stockmind_dev to stockmind_auth, stockmind_app;
alter role stockmind_auth in database stockmind_dev set search_path = stockmind_auth;
alter role stockmind_app in database stockmind_dev set search_path = public;
alter role stockmind_auth set statement_timeout = '5s';
alter role stockmind_app set statement_timeout = '5s';
alter role stockmind_auth set idle_in_transaction_session_timeout = '10s';
alter role stockmind_app set idle_in_transaction_session_timeout = '10s';

create table stockmind_auth."user" (
  id uuid primary key, name text not null, email text not null unique,
  "emailVerified" boolean not null default false, image text,
  "createdAt" timestamptz not null, "updatedAt" timestamptz not null
);
create table stockmind_auth.session (
  id uuid primary key, "expiresAt" timestamptz not null, token text not null unique,
  "createdAt" timestamptz not null, "updatedAt" timestamptz not null,
  "ipAddress" text, "userAgent" text,
  "userId" uuid not null references stockmind_auth."user"(id) on delete cascade
);
create index session_user_id_idx on stockmind_auth.session ("userId");
create table stockmind_auth.account (
  id uuid primary key, "accountId" text not null, "providerId" text not null,
  "userId" uuid not null references stockmind_auth."user"(id) on delete cascade,
  "accessToken" text, "refreshToken" text, "idToken" text,
  "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz,
  scope text, password text,
  "createdAt" timestamptz not null, "updatedAt" timestamptz not null
);
create index account_user_id_idx on stockmind_auth.account ("userId");
create table stockmind_auth.verification (
  id uuid primary key, identifier text not null, value text not null,
  "expiresAt" timestamptz not null,
  "createdAt" timestamptz not null, "updatedAt" timestamptz not null
);
create index verification_identifier_idx on stockmind_auth.verification (identifier);
create table stockmind_auth."rateLimit" (
  id uuid primary key, key text not null unique,
  count integer not null, "lastRequest" bigint not null
);
revoke all on all tables in schema stockmind_auth from public, anon, authenticated, service_role, stockmind_auth, stockmind_app;
grant select on stockmind_auth."user", stockmind_auth.account to stockmind_auth;
grant update (password, "updatedAt") on stockmind_auth.account to stockmind_auth;
grant select, insert, update, delete on stockmind_auth.session, stockmind_auth."rateLimit" to stockmind_auth;
-- Auth runtime has no business privileges. App cannot read credentials/sessions.
grant authenticated to stockmind_app;
