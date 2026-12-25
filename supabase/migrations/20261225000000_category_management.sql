-- D Faz 5: kategori yazma izinleri. Ürün/stok yazma kapalı kalır.
-- Sunucu aynı normalleştirmeyi yapar; bu kısıt doğrudan DB isteğini de sınırlar.
alter table public.categories add constraint categories_name_normalized check (
  name = regexp_replace(name, '[[:space:]]+', ' ', 'g') and name is nfc normalized
);

-- id ve created_at istemciden yazılamaz.
grant insert (name), update (name), delete on table public.categories to authenticated;

create policy categories_admin_insert on public.categories
  for insert to authenticated with check ((select public.is_allowed_admin()));
create policy categories_admin_update on public.categories
  for update to authenticated
  using ((select public.is_allowed_admin()))
  with check ((select public.is_allowed_admin()));
-- Bağlı ürünü olan kategori ayrıca products FK'si (ON DELETE RESTRICT) ile korunur.
create policy categories_admin_delete on public.categories
  for delete to authenticated using ((select public.is_allowed_admin()));

comment on table public.categories is
  'Düz ürün grupları; alt kategori yok. Yalnız etkin yönetici ekler, adını değiştirir veya ürünsüz kategoriyi siler.';
