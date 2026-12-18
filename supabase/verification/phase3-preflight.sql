-- Yetkili bağlantıda, migration ÖNCESİ çalıştırılır. Kullanıcı verisi döndürmez.
begin read only;

select current_database() as database_name, current_user as database_role,
  current_setting('server_version') as postgres_version,
  current_setting('server_version_num') as postgres_version_num,
  d.datcollate as lc_collate, d.datctype as lc_ctype,
  d.datlocprovider as locale_provider,
  coalesce(to_jsonb(d)->>'datlocale', to_jsonb(d)->>'daticulocale') as provider_locale
from pg_database d where d.datname = current_database();

select n.nspname as schema_name, c.relname as table_name,
  pg_get_userbyid(c.relowner) as owner, c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm')
order by c.relname;

select schemaname, tablename, policyname, roles, cmd
from pg_policies where schemaname = 'public'
order by tablename, policyname;

select table_name, grantee, privilege_type
from information_schema.table_privileges
where table_schema = 'public'
order by table_name, grantee, privilege_type;

select p.oid::regprocedure::text as function_signature,
  pg_get_userbyid(p.proowner) as owner, p.prosecdef as security_definer,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_execute,
  has_function_privilege('service_role', p.oid, 'EXECUTE') as service_role_execute
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by function_signature;

select pg_get_userbyid(d.defaclrole) as owner,
  coalesce(n.nspname, '(global)') as schema_name,
  d.defaclobjtype as object_type, d.defaclacl::text as default_acl
from pg_default_acl d left join pg_namespace n on n.oid = d.defaclnamespace
where n.nspname = 'public' or d.defaclnamespace = 0;

-- Sentetik auth fixture'larını etkileyebilecek özel trigger'ları önce incele.
select tgname, tgfoid::regprocedure::text as function_signature
from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal;

select to_regclass('supabase_migrations.schema_migrations') is not null
  as migration_history_exists;

-- Var olan iş tablosuna migration uygulanmaz; temiz kabul edip reset yapılmaz.
do $guard$
begin
  if exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname in ('allowed_users', 'categories', 'products', 'stock_movements')
  ) then
    raise exception 'StockMind nesnesi zaten var: migration geçmişini ve şemayı inceleyin; reset yapmayın.';
  end if;
end;
$guard$;

rollback;
