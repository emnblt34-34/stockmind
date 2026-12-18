-- Yerel gelistirme metaverisi; parola/kimlik/urun verisi dondurmez.
select jsonb_pretty(jsonb_build_object(
  'checkedAt', clock_timestamp(),
  'environment', 'local-postgresql',
  'database', current_database(),
  'serverVersion', current_setting('server_version'),
  'serverVersionNum', current_setting('server_version_num'),
  'listenAddresses', current_setting('listen_addresses'),
  'port', current_setting('port'),
  'timezone', current_setting('TimeZone'),
  'locale', (select jsonb_build_object(
    'provider', datlocprovider, 'libcCollate', datcollate, 'libcCtype', datctype,
    'icuLocale', coalesce(to_jsonb(d)->>'datlocale', to_jsonb(d)->>'daticulocale')
  ) from pg_database d where datname = current_database()),
  'turkishCaseCheck', lower('IİÖÜÇĞŞ') = 'ıiöüçğş',
  'passwordEncryption', current_setting('password_encryption'),
  'hostAuthMethods', (select jsonb_agg(distinct auth_method) from pg_hba_file_rules where type = 'host'),
  'tables', (select jsonb_agg(jsonb_build_object(
    'name', c.relname, 'rlsEnabled', c.relrowsecurity,
    'policyCount', (select count(*) from pg_policy p where p.polrelid = c.oid),
    'apiRolesHaveAnyPrivilege', exists (
      select 1 from unnest(array['anon', 'authenticated', 'service_role']) r(role_name)
      cross join unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) v(privilege_name)
      where has_table_privilege(r.role_name, c.oid, v.privilege_name)
    )
  ) order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'),
  'triggerFunctionExecutableByApiRoles', exists (
    select 1 from unnest(array['anon', 'authenticated', 'service_role']) r(role_name)
    where has_function_privilege(r.role_name, 'public.reject_stock_movement_mutation()', 'EXECUTE')
  ),
  'migrationHistory', (select jsonb_agg(to_jsonb(m) order by version) from stockmind_local.migrations m),
  'rowCountsAfterRollback', jsonb_build_object(
    'authUsers', (select count(*) from auth.users),
    'allowedUsers', (select count(*) from public.allowed_users),
    'categories', (select count(*) from public.categories),
    'products', (select count(*) from public.products),
    'stockMovements', (select count(*) from public.stock_movements)
  ),
  'authScope', 'Local FK/test contract only; no Supabase Auth service',
  'hostedSupabaseVerified', false,
  'anonymousHttpApiTested', false
));
