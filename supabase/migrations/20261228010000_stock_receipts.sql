-- D Faz 7: hareket kaydı ve bakiye değişikliği için tek yol.
-- Tablolara yazma izni açılmaz; istemci yalnız bu işlevi çalıştırabilir.
-- D8 çıkışı, D9 düzeltmeyi aynı işleve ekler; ikinci bir bakiye yolu kurulmaz.
--
-- SECURITY DEFINER gerekçesi: çağıran rolün stock_movements ve current_stock yazma
-- izni yoktur. Bu yüzden izin içeride yeniden denetlenir, işlemi yapan kişi
-- parametreden değil oturumdan alınır ve search_path boştur.
create function public.record_stock_movement(
  p_request_id uuid,
  p_product_id uuid,
  p_movement_type text,
  p_quantity numeric,
  p_reason text default null
)
returns table (stock_after numeric, replayed boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_existing public.stock_movements;
  v_sign integer;
  v_now timestamptz;
begin
  if public.is_allowed_admin() is not true then
    raise exception using errcode = '42501', message = 'Stok hareketi için yetki yok.';
  end if;

  -- Aynı ürünün işlemleri bu kilitte sıraya girer. Tekrar kontrolü kilitten sonra
  -- yapılır; böylece aynı anda gelen ikinci istek ilkinin kaydını görür.
  -- Ürün yoksa kararı hareketin yabancı anahtarı verir.
  select current_stock into stock_after
    from public.products where id = p_product_id for no key update;

  select * into v_existing
    from public.stock_movements where request_id = p_request_id;
  if found then
    if row(v_existing.product_id, v_existing.movement_type, v_existing.quantity,
           v_existing.reason, v_existing.created_by)
       is distinct from row(p_product_id, p_movement_type, p_quantity, p_reason, v_actor)
    then
      raise exception using errcode = '23505',
        constraint = 'stock_movements_request_key',
        message = 'Bu işlem kimliği farklı içerikle kullanılmış.';
    end if;
    replayed := true;
    return next;
    return;
  end if;

  v_sign := case when p_movement_type in ('opening', 'in') then 1 end;
  if v_sign is null then
    raise exception using errcode = '23514',
      constraint = 'stock_movements_type_open',
      message = 'Bu hareket türü henüz kullanıma açık değil.';
  end if;

  if p_movement_type = 'opening' and exists (
    select 1 from public.stock_movements where product_id = p_product_id
  ) then
    raise exception using errcode = '23514',
      constraint = 'stock_movements_opening_first',
      message = 'Açılış stoğu yalnız ürünün ilk hareketi olabilir.';
  end if;

  -- now() işlemin başlangıcıdır ve kilitte beklemeyi saymaz. Kilitten sonraki saat,
  -- bir ürünün hareketlerini bakiyenin gerçek değişme sırasıyla saklar.
  v_now := clock_timestamp();
  insert into public.stock_movements
    (request_id, product_id, created_by, movement_type, quantity, reason, occurred_at, created_at)
  values
    (p_request_id, p_product_id, v_actor, p_movement_type, p_quantity, p_reason, v_now, v_now)
  on conflict (request_id) do nothing;
  if not found then
    -- Yalnız aynı kimlik aynı anda başka bir ürün için kaydedildiyse olur.
    raise exception using errcode = '23505',
      constraint = 'stock_movements_request_key',
      message = 'Bu işlem kimliği farklı içerikle kullanılmış.';
  end if;

  update public.products set current_stock = current_stock + v_sign * p_quantity
    where id = p_product_id
    returning current_stock into stock_after;
  replayed := false;
  return next;
end;
$function$;

revoke all on function public.record_stock_movement(uuid, uuid, text, numeric, text)
  from public, anon, authenticated, service_role;
grant execute on function public.record_stock_movement(uuid, uuid, text, numeric, text)
  to authenticated;

comment on function public.record_stock_movement(uuid, uuid, text, numeric, text) is
  'Hareketi ekler ve bakiyeyi aynı işlemde değiştirir. Aynı kimlik ve içerik tekrarında yeni kayıt açmaz, güncel stoğu döndürür. D7: yalnız opening ve in.';
comment on column public.stock_movements.request_id is
  'İstek kimliği. Aynı içerikle tekrar yeni hareket açmaz; farklı içerik 23505 ile reddedilir.';
