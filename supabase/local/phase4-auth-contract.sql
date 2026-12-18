-- Yerel Better Auth oturumlarını ortak DB politika sözleşmesine uyarlar.
-- request.jwt.claims, istek kullanıcı kimliği veya istemci rolüne güvenmez.
do $block$
begin
  if current_database() <> 'stockmind_dev' or not exists (
    select 1 from stockmind_local.environment where project = 'stockmind-local-phase3'
  ) then raise exception 'Yerel StockMind ortamı doğrulanamadı'; end if;
end;
$block$;

create view auth.sessions as
  select id, "userId" as user_id, "expiresAt" as not_after
  from stockmind_auth.session;
revoke all on auth.sessions from public, anon, authenticated, service_role, stockmind_app, stockmind_auth;
comment on view auth.sessions is 'Gerçek Better Auth oturumlarının yerel DB politika uyarlaması; Supabase hizmeti değildir.';

create function auth.jwt() returns jsonb
language sql stable security definer set search_path = '' as $function$
  select coalesce((
    select jsonb_build_object('sub', s."userId", 'session_id', s.id,
      'exp', extract(epoch from s."expiresAt"))
    from stockmind_auth.session s
    where s.token = nullif(current_setting('stockmind.session_token', true), '')
      and s."expiresAt" > now()
  ), '{}'::jsonb);
$function$;
create function auth.uid() returns uuid
language sql stable security definer set search_path = '' as $function$
  select nullif(auth.jwt() ->> 'sub', '')::uuid;
$function$;
revoke all on function auth.jwt(), auth.uid() from public, anon, authenticated, service_role, stockmind_app, stockmind_auth;
