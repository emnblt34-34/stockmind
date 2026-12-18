-- D4: Kimlik Auth tarafından; izin ve oturum geçerliliği DB tarafından doğrulanır.
-- auth.uid/auth.jwt/auth.sessions gerçek Supabase projesinde Auth'a aittir.
create function public.is_allowed_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    coalesce((auth.jwt() ->> 'exp')::numeric, 0) > extract(epoch from now())
    and exists (
      select 1
      from public.allowed_users as permitted
      join auth.sessions as session on session.user_id = permitted.user_id
      where permitted.user_id = (select auth.uid())
        and permitted.is_active
        and session.id = nullif(auth.jwt() ->> 'session_id', '')::uuid
        and (session.not_after is null or session.not_after > now())
    );
$function$;

revoke all on function public.is_allowed_admin() from public, anon, authenticated, service_role;
grant execute on function public.is_allowed_admin() to authenticated;
grant usage on schema public to authenticated;

-- D4 yalnız okuma açar. Yazma, kategori/ürün ve atomik stok fazlarında açılır.
revoke all on table public.allowed_users, public.categories, public.products, public.stock_movements
  from public, anon, authenticated, service_role;
grant select on table public.categories, public.products, public.stock_movements to authenticated;

create policy categories_admin_read on public.categories
  for select to authenticated using ((select public.is_allowed_admin()));
create policy products_admin_read on public.products
  for select to authenticated using ((select public.is_allowed_admin()));
create policy stock_movements_admin_read on public.stock_movements
  for select to authenticated using ((select public.is_allowed_admin()));

comment on function public.is_allowed_admin() is
  'Yalnız doğrulanmış JWT bağlamı: etkin tek yönetici, süre ve mevcut Auth oturumu. Kullanıcı argümanı/metadata rolü yok.';
comment on table public.allowed_users is
  'İzin yalnız güvenilir DB yöneticisince verilir/geri alınır. API rollerine okuma/yazma ve otomatik kayıt yolu yok.';
