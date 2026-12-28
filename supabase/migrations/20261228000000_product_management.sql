-- D Faz 6: ürün yazma izinleri ve arşivli ürüne hareket yasağı.
-- Sunucu aynı normalleştirmeyi yapar; bu kısıt doğrudan DB isteğini de sınırlar.
alter table public.products add constraint products_name_normalized check (
  name = regexp_replace(name, '[[:space:]]+', ' ', 'g') and name is nfc normalized
);

-- current_stock, tracking_started_at, id ve created_at istemciden yazılamaz.
-- DELETE izni yok: ürün silinmez, archived_at ile arşivlenir.
grant insert (category_id, sku, name, minimum_stock, lead_time_days, safety_days)
  on table public.products to authenticated;
grant update (category_id, sku, name, minimum_stock, lead_time_days, safety_days, archived_at)
  on table public.products to authenticated;

create policy products_admin_insert on public.products
  for insert to authenticated with check ((select public.is_allowed_admin()));
create policy products_admin_update on public.products
  for update to authenticated
  using ((select public.is_allowed_admin()))
  with check ((select public.is_allowed_admin()));

-- SECURITY DEFINER: karar, hareketi ekleyen rolün satır görünürlüğüne bağlı olmasın.
-- Satır kilidi aynı anda yapılan arşivlemeyi sıraya sokar. Bakiye güncellemesiyle
-- aynı kilit türüdür; D7-D9 işlemi ürünü önce kilitlediğinde ek bekleme doğurmaz.
create function public.reject_archived_product_movement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  product_archived_at timestamptz;
begin
  select archived_at into product_archived_at
    from public.products where id = new.product_id for no key update;
  if product_archived_at is not null then
    raise exception using
      errcode = '23514',
      constraint = 'stock_movements_product_active',
      message = 'Arşivli ürüne yeni stok hareketi eklenemez.';
  end if;
  -- Ürün yoksa kararı mevcut yabancı anahtar verir.
  return new;
end;
$function$;

revoke all on function public.reject_archived_product_movement()
  from public, anon, authenticated, service_role;

create trigger stock_movements_product_active
before insert on public.stock_movements
for each row execute function public.reject_archived_product_movement();

comment on table public.products is
  'Yalnız etkin yönetici ekler, düzenler ve arşivler. Silme ve doğrudan bakiye yazma izni yok.';
