-- D Faz 9: gerekçeli düzeltme girişi/çıkışı ve hareket geçmişinin okunması.
-- Düzeltme eski kaydı değiştirmez; aynı işlevden geçen yeni bir harekettir.

-- Türün yönü tek yerde tutulur: kayıt işlevi ve geçmiş sorgusu bunu kullanır.
-- Tüketim analizi yöne değil türe bakar: yalnız 'out' sayılır (IS_KURALLARI.md).
create function public.stock_movement_sign(p_movement_type text)
returns integer
language sql
immutable
set search_path = ''
as $function$
  select case
    when p_movement_type in ('opening', 'in', 'adjustment_in') then 1
    when p_movement_type in ('out', 'adjustment_out') then -1
  end;
$function$;

revoke all on function public.stock_movement_sign(text)
  from public, anon, authenticated, service_role;
grant execute on function public.stock_movement_sign(text) to authenticated;

comment on function public.stock_movement_sign(text) is
  'Hareket türünün bakiyeye etkisi: 1, -1; bilinmeyen türde null.';

-- D8'den farkı yalnız yönün yukarıdaki işlevden gelmesidir. Yetki, kilit, tekrar,
-- arşiv ve yetersiz stok kontrolleri düzeltmeler için de aynen çalışır. Gerekçesiz
-- düzeltmeyi stock_movements_adjustment_reason_required kısıtı reddeder.
-- "create or replace" sahibi ve EXECUTE izinlerini korur.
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
  v_sign integer := public.stock_movement_sign(p_movement_type);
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

  if v_sign is null then
    raise exception using errcode = '23514',
      constraint = 'stock_movements_type_valid',
      message = 'Geçersiz hareket türü.';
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
  'Hareketi ekler ve bakiyeyi aynı işlemde değiştirir. Aynı kimlik ve içerik tekrarında yeni kayıt açmaz, güncel stoğu döndürür. Yetersiz stokta çıkışı ve düzeltme çıkışını reddeder. Düzeltmede gerekçe zorunludur.';

-- Geçmişte "işlemi yapan" alanı için. İstemci auth.users ve allowed_users tablolarını
-- okuyamaz; bu işlev yalnız izin listesindeki hesapların e-postasını, yalnız etkin
-- yöneticiye verir. İzni kaldırılmış eski yöneticiler de geçmişte görünür kalır.
create function public.list_movement_actors()
returns table (user_id uuid, email text)
language sql
stable
security definer
set search_path = ''
as $function$
  select account.id, account.email::text
  from public.allowed_users as permitted
  join auth.users as account on account.id = permitted.user_id
  where (select public.is_allowed_admin());
$function$;

revoke all on function public.list_movement_actors()
  from public, anon, authenticated, service_role;
grant execute on function public.list_movement_actors() to authenticated;

comment on function public.list_movement_actors() is
  'Hareket geçmişindeki yöneticilerin e-postası. Yalnız etkin yönetici oturumunda satır döndürür.';
