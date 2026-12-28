-- D Faz 8: normal çıkış aynı işleve eklenir; ikinci bir bakiye yolu kurulmaz.
-- D7'den farkı: 'out' türünün yönü ve yetersiz stok kontrolü. Kilit, tekrar kontrolü
-- ve yazma sırası aynıdır. "create or replace" sahibi ve EXECUTE izinlerini korur.
-- Düzeltme türleri D9'a kadar kapalıdır.
create or replace function public.record_stock_movement(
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

  v_sign := case
    when p_movement_type in ('opening', 'in') then 1
    when p_movement_type = 'out' then -1
  end;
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

  -- stock_after kilit altında okundu; bu işlem bitene kadar başka işlem değiştiremez.
  -- Hata yukarıdaki kaydı da geri alır. products_stock_valid ikinci güvencedir.
  if v_sign < 0 and stock_after < p_quantity then
    raise exception using errcode = '23514',
      constraint = 'stock_movements_stock_sufficient',
      message = 'Mevcut stok bu çıkış için yeterli değil.',
      detail = stock_after::text;
  end if;

  update public.products set current_stock = current_stock + v_sign * p_quantity
    where id = p_product_id
    returning current_stock into stock_after;
  replayed := false;
  return next;
end;
$function$;

comment on function public.record_stock_movement(uuid, uuid, text, numeric, text) is
  'Hareketi ekler ve bakiyeyi aynı işlemde değiştirir. Aynı kimlik ve içerik tekrarında yeni kayıt açmaz, güncel stoğu döndürür. Yetersiz stokta çıkışı reddeder. D8: opening, in ve out.';
