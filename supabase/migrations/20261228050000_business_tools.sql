-- D sonrası geliştirme: tedarikçi, satın alma siparişi, çoklu hareket, sayım,
-- barkod/fiyat/raf bilgisi ve işletme ayarları.
-- Bakiye kuralı değişmez: stok yalnız record_stock_movement içinde değişir. Buradaki
-- çoklu işlemler o işlevi çağırır; ikinci bir bakiye yolu kurulmaz.

-- Tedarikçiler -------------------------------------------------------------
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact text,
  phone text,
  email text,
  note text,
  created_at timestamptz not null default now(),
  constraint suppliers_name_valid check (
    name = btrim(name) and char_length(name) between 1 and 150
    and name = regexp_replace(name, '[[:space:]]+', ' ', 'g') and name is nfc normalized
  ),
  constraint suppliers_contact_valid check (
    contact is null or (contact = btrim(contact) and char_length(contact) between 1 and 150)
  ),
  constraint suppliers_phone_valid check (phone is null or phone ~ '^\+?[0-9 ()-]{5,30}$'),
  constraint suppliers_email_valid check (
    email is null or (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
  ),
  constraint suppliers_note_valid check (
    note is null or (note = btrim(note) and char_length(note) between 1 and 500)
  )
);
create unique index suppliers_name_key on public.suppliers (lower(name));

-- Ürüne isteğe bağlı bilgiler ----------------------------------------------
-- Fiyatlar kuruş tamsayısıdır; ikili kayan nokta kullanılmaz (IS_KURALLARI.md).
alter table public.products
  add column supplier_id uuid references public.suppliers (id) on delete restrict,
  add column barcode text,
  add column shelf text,
  add column purchase_price numeric,
  add column sale_price numeric,
  add constraint products_barcode_key unique (barcode),
  add constraint products_barcode_valid check (
    barcode is null or barcode collate "C" ~ '^[A-Z0-9-]{4,48}$'
  ),
  add constraint products_shelf_valid check (
    shelf is null or (shelf = btrim(shelf) and char_length(shelf) between 1 and 40)
  ),
  add constraint products_purchase_price_valid check (
    purchase_price is null
    or (purchase_price between 0 and 2147483647 and purchase_price = trunc(purchase_price))
  ),
  add constraint products_sale_price_valid check (
    sale_price is null
    or (sale_price between 0 and 2147483647 and sale_price = trunc(sale_price))
  );
create index products_supplier_idx on public.products (supplier_id);

grant insert (supplier_id, barcode, shelf, purchase_price, sale_price)
  on table public.products to authenticated;
grant update (supplier_id, barcode, shelf, purchase_price, sale_price)
  on table public.products to authenticated;

-- Satın alma siparişleri ---------------------------------------------------
create table public.purchase_orders (
  id uuid primary key,
  number integer generated always as identity,
  supplier_id uuid not null references public.suppliers (id) on delete restrict,
  status text not null default 'draft',
  expected_on date,
  note text,
  created_by uuid not null references public.allowed_users (user_id) on delete restrict,
  created_at timestamptz not null default now(),
  ordered_at timestamptz,
  closed_at timestamptz,
  constraint purchase_orders_number_key unique (number),
  constraint purchase_orders_status_valid check (
    status in ('draft', 'ordered', 'received', 'cancelled')
  ),
  constraint purchase_orders_note_valid check (
    note is null or (note = btrim(note) and char_length(note) between 1 and 500)
  ),
  constraint purchase_orders_expected_valid check (
    expected_on is null or expected_on between date '2000-01-01' and date '2100-12-31'
  )
);
create index purchase_orders_supplier_idx on public.purchase_orders (supplier_id);
create index purchase_orders_created_idx on public.purchase_orders (created_at desc, id desc);
create index purchase_orders_actor_idx on public.purchase_orders (created_by);

create table public.purchase_order_lines (
  order_id uuid not null references public.purchase_orders (id) on delete restrict,
  product_id uuid not null references public.products (id) on delete restrict,
  quantity numeric not null,
  received_quantity numeric not null default 0,
  unit_price numeric,
  primary key (order_id, product_id),
  constraint purchase_order_lines_quantity_valid check (
    quantity between 1 and 2147483647 and quantity = trunc(quantity)
  ),
  constraint purchase_order_lines_received_valid check (
    received_quantity between 0 and quantity and received_quantity = trunc(received_quantity)
  ),
  constraint purchase_order_lines_price_valid check (
    unit_price is null or (unit_price between 0 and 2147483647 and unit_price = trunc(unit_price))
  )
);
create index purchase_order_lines_product_idx on public.purchase_order_lines (product_id);

-- Çoklu işlemlerin istek kimliği. Aynı içerik tekrarında ikinci kez kaydedilmez.
create table public.stock_batches (
  request_id uuid primary key,
  kind text not null check (kind in ('movements', 'count', 'receipt')),
  content jsonb not null,
  created_by uuid not null references public.allowed_users (user_id) on delete restrict,
  created_at timestamptz not null default now()
);
create index stock_batches_actor_idx on public.stock_batches (created_by);

-- İşletme bilgisi: tek satır -----------------------------------------------
create table public.business_settings (
  id boolean primary key default true check (id),
  name text not null default 'İşletmem',
  phone text,
  address text,
  constraint business_settings_name_valid check (
    name = btrim(name) and char_length(name) between 1 and 100
  ),
  constraint business_settings_phone_valid check (
    phone is null or phone ~ '^\+?[0-9 ()-]{5,30}$'
  ),
  constraint business_settings_address_valid check (
    address is null or (address = btrim(address) and char_length(address) between 1 and 300)
  )
);
insert into public.business_settings default values;

-- Erişim: önce her şey kapatılır, sonra gerekeni açılır ----------------------
alter table public.suppliers enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.purchase_order_lines enable row level security;
alter table public.stock_batches enable row level security;
alter table public.business_settings enable row level security;

revoke all privileges on table
  public.suppliers, public.purchase_orders, public.purchase_order_lines,
  public.stock_batches, public.business_settings
  from public, anon, authenticated, service_role;
revoke all privileges on sequence public.purchase_orders_number_seq
  from public, anon, authenticated, service_role;

grant select, delete on table public.suppliers to authenticated;
grant insert (name, contact, phone, email, note) on table public.suppliers to authenticated;
grant update (name, contact, phone, email, note) on table public.suppliers to authenticated;
-- Siparişler yalnız aşağıdaki işlevlerle değişir; stock_batches istemciye kapalıdır.
grant select on table public.purchase_orders, public.purchase_order_lines to authenticated;
grant select on table public.business_settings to authenticated;
grant update (name, phone, address) on table public.business_settings to authenticated;

create policy suppliers_admin_read on public.suppliers
  for select to authenticated using ((select public.is_allowed_admin()));
create policy suppliers_admin_insert on public.suppliers
  for insert to authenticated with check ((select public.is_allowed_admin()));
create policy suppliers_admin_update on public.suppliers
  for update to authenticated
  using ((select public.is_allowed_admin()))
  with check ((select public.is_allowed_admin()));
create policy suppliers_admin_delete on public.suppliers
  for delete to authenticated using ((select public.is_allowed_admin()));
create policy purchase_orders_admin_read on public.purchase_orders
  for select to authenticated using ((select public.is_allowed_admin()));
create policy purchase_order_lines_admin_read on public.purchase_order_lines
  for select to authenticated using ((select public.is_allowed_admin()));
create policy business_settings_admin_read on public.business_settings
  for select to authenticated using ((select public.is_allowed_admin()));
create policy business_settings_admin_update on public.business_settings
  for update to authenticated
  using ((select public.is_allowed_admin()))
  with check ((select public.is_allowed_admin()));

-- İç işlev: istemci çalıştıramaz. true, aynı isteğin daha önce kaydedildiğini söyler.
create function public.claim_stock_batch(p_request_id uuid, p_kind text, p_content jsonb)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_existing public.stock_batches;
begin
  insert into public.stock_batches (request_id, kind, content, created_by)
    values (p_request_id, p_kind, p_content, auth.uid())
    on conflict (request_id) do nothing;
  if found then return false; end if;
  select * into v_existing from public.stock_batches where request_id = p_request_id;
  if row(v_existing.kind, v_existing.content, v_existing.created_by)
     is distinct from row(p_kind, p_content, auth.uid()) then
    raise exception using errcode = '23505',
      constraint = 'stock_batches_request_key',
      message = 'Bu işlem kimliği farklı içerikle kullanılmış.';
  end if;
  return true;
end;
$function$;

-- İç işlev: satırları denetler ve ürün kimliği sırasıyla verir. Sabit sıra, aynı
-- ürünleri farklı sırayla isteyen iki işlemin birbirini kilitlemesini önler.
create function public.stock_batch_lines(p_lines jsonb)
returns table (product_id uuid, line jsonb)
language plpgsql
stable
set search_path = ''
as $function$
begin
  if jsonb_typeof(p_lines) is distinct from 'array'
     or jsonb_array_length(p_lines) not between 1 and 200 then
    raise exception using errcode = '23514',
      constraint = 'stock_batches_lines_valid',
      message = 'Bir işlemde 1 ile 200 arasında ürün olabilir.';
  end if;
  if (select count(*) <> count(distinct (item ->> 'productId')::uuid)
      from jsonb_array_elements(p_lines) as item) then
    raise exception using errcode = '23514',
      constraint = 'stock_batches_lines_valid',
      message = 'Aynı ürün bir işlemde yalnız bir kez yer alabilir.';
  end if;
  return query
    select (item ->> 'productId')::uuid as id, item
    from jsonb_array_elements(p_lines) as item order by id;
end;
$function$;

-- İç işlev: tek satırı ortak hareket işlevinden geçirir ve hatanın hangi ürüne ait
-- olduğunu DETAIL alanına yazar.
create function public.record_batch_line(
  p_request_id uuid, p_product_id uuid, p_type text, p_quantity numeric, p_reason text
)
returns numeric
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_stock numeric;
  v_constraint text;
  v_state text;
  v_message text;
  v_detail text;
begin
  select stock_after into v_stock from public.record_stock_movement(
    md5(p_request_id::text || ':' || p_product_id::text)::uuid,
    p_product_id, p_type, p_quantity, p_reason);
  return v_stock;
exception when integrity_constraint_violation then
  get stacked diagnostics
    v_constraint = constraint_name, v_state = returned_sqlstate,
    v_message = message_text, v_detail = pg_exception_detail;
  raise exception using errcode = v_state, constraint = v_constraint, message = v_message,
    detail = json_build_object('productId', p_product_id,
      'stock', case when v_constraint = 'stock_movements_stock_sufficient'
        then v_detail::numeric end)::text;
end;
$function$;

-- Birden çok ürünün girişi veya çıkışı: hepsi kaydedilir ya da hiçbiri.
create function public.record_stock_batch(
  p_request_id uuid, p_type text, p_lines jsonb, p_reason text default null
)
returns table (product_id uuid, stock_after numeric, replayed boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_line record;
  v_replayed boolean;
begin
  if public.is_allowed_admin() is not true then
    raise exception using errcode = '42501', message = 'Stok hareketi için yetki yok.';
  end if;
  if p_type is null or p_type not in ('in', 'out') then
    raise exception using errcode = '23514',
      constraint = 'stock_movements_type_valid', message = 'Geçersiz hareket türü.';
  end if;
  v_replayed := public.claim_stock_batch(p_request_id, 'movements',
    jsonb_build_object('type', p_type, 'lines', p_lines, 'reason', p_reason));
  for v_line in select * from public.stock_batch_lines(p_lines) loop
    product_id := v_line.product_id;
    replayed := v_replayed;
    if v_replayed then
      select p.current_stock into stock_after from public.products p
        where p.id = v_line.product_id;
    else
      stock_after := public.record_batch_line(p_request_id, v_line.product_id, p_type,
        (v_line.line ->> 'quantity')::numeric, p_reason);
    end if;
    return next;
  end loop;
end;
$function$;

-- Sayım: farkı düzeltme hareketi olarak yazar. "expected" sayım listesinde görülen
-- stoktur; o andan sonra değiştiyse fark yanlış olacağı için işlem reddedilir.
create function public.record_stock_count(
  p_request_id uuid, p_lines jsonb, p_reason text
)
returns table (product_id uuid, difference numeric, stock_after numeric, replayed boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_line record;
  v_replayed boolean;
  v_expected numeric;
  v_counted numeric;
  v_product record;
begin
  if public.is_allowed_admin() is not true then
    raise exception using errcode = '42501', message = 'Stok sayımı için yetki yok.';
  end if;
  v_replayed := public.claim_stock_batch(p_request_id, 'count',
    jsonb_build_object('lines', p_lines, 'reason', p_reason));
  for v_line in select * from public.stock_batch_lines(p_lines) loop
    v_expected := (v_line.line ->> 'expected')::numeric;
    v_counted := (v_line.line ->> 'counted')::numeric;
    if v_expected is null or v_counted is null
       or v_counted not between 0 and 2147483647 or v_counted <> trunc(v_counted) then
      raise exception using errcode = '23514',
        constraint = 'stock_movements_quantity_valid', message = 'Geçersiz sayım miktarı.',
        detail = json_build_object('productId', v_line.product_id)::text;
    end if;
    product_id := v_line.product_id;
    difference := v_counted - v_expected;
    replayed := v_replayed;
    select p.current_stock, p.archived_at into v_product
      from public.products p where p.id = v_line.product_id for no key update;
    if not found then
      raise exception using errcode = '23503',
        constraint = 'stock_movements_product_id_fkey', message = 'Ürün bulunamadı.',
        detail = json_build_object('productId', v_line.product_id)::text;
    end if;
    stock_after := v_product.current_stock;
    if not v_replayed then
      if v_product.current_stock <> v_expected then
        raise exception using errcode = '23514',
          constraint = 'stock_count_unchanged',
          message = 'Stok, sayım sırasında değişti.',
          detail = json_build_object('productId', v_line.product_id,
            'stock', v_product.current_stock)::text;
      end if;
      if difference <> 0 then
        stock_after := public.record_batch_line(p_request_id, v_line.product_id,
          case when difference > 0 then 'adjustment_in' else 'adjustment_out' end,
          abs(difference), p_reason);
      end if;
    end if;
    return next;
  end loop;
end;
$function$;

-- Sipariş taslağı: kimliği istemci üretir; aynı kaydın tekrarı ikinci taslak açmaz.
create function public.save_purchase_order(
  p_order_id uuid, p_supplier_id uuid, p_expected_on date, p_note text, p_lines jsonb
)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_number integer;
  v_status text;
begin
  if public.is_allowed_admin() is not true then
    raise exception using errcode = '42501', message = 'Sipariş için yetki yok.';
  end if;
  insert into public.purchase_orders (id, supplier_id, expected_on, note, created_by)
    values (p_order_id, p_supplier_id, p_expected_on, p_note, auth.uid())
    on conflict (id) do nothing;
  select o.number, o.status into v_number, v_status
    from public.purchase_orders o where o.id = p_order_id for update;
  if v_status <> 'draft' then
    raise exception using errcode = '23514',
      constraint = 'purchase_orders_draft_only',
      message = 'Yalnız taslak sipariş değiştirilebilir.';
  end if;
  update public.purchase_orders
    set supplier_id = p_supplier_id, expected_on = p_expected_on, note = p_note
    where id = p_order_id;
  delete from public.purchase_order_lines where order_id = p_order_id;
  insert into public.purchase_order_lines (order_id, product_id, quantity, unit_price)
    select p_order_id, l.product_id, (l.line ->> 'quantity')::numeric,
      (l.line ->> 'unitPrice')::numeric
    from public.stock_batch_lines(p_lines) l;
  return v_number;
end;
$function$;

create function public.set_purchase_order_status(p_order_id uuid, p_status text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_status text;
begin
  if public.is_allowed_admin() is not true then
    raise exception using errcode = '42501', message = 'Sipariş için yetki yok.';
  end if;
  select status into v_status from public.purchase_orders where id = p_order_id for update;
  if not found then return null; end if;
  -- Aynı isteğin tekrarı bir şey değiştirmez.
  if v_status = p_status then return v_status; end if;
  if not ((v_status = 'draft' and p_status in ('ordered', 'cancelled'))
       or (v_status = 'ordered' and p_status = 'cancelled')) then
    raise exception using errcode = '23514',
      constraint = 'purchase_orders_transition_valid',
      message = 'Sipariş bu duruma geçirilemez.';
  end if;
  update public.purchase_orders
    set status = p_status,
      ordered_at = case when p_status = 'ordered' then now() else ordered_at end,
      closed_at = case when p_status = 'cancelled' then now() end
    where id = p_order_id;
  return p_status;
end;
$function$;

-- Teslim alma: stok girişi ve siparişin gelen miktarı aynı işlemde yazılır.
create function public.receive_purchase_order(
  p_request_id uuid, p_order_id uuid, p_lines jsonb
)
returns table (status text, replayed boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_order public.purchase_orders;
  v_line record;
  v_quantity numeric;
begin
  if public.is_allowed_admin() is not true then
    raise exception using errcode = '42501', message = 'Teslim alma için yetki yok.';
  end if;
  select * into v_order from public.purchase_orders o where o.id = p_order_id for update;
  if not found then
    raise exception using errcode = '23503',
      constraint = 'purchase_order_lines_order_id_fkey', message = 'Sipariş bulunamadı.';
  end if;
  replayed := public.claim_stock_batch(p_request_id, 'receipt',
    jsonb_build_object('order', p_order_id, 'lines', p_lines));
  if replayed then
    status := v_order.status;
    return next;
    return;
  end if;
  if v_order.status <> 'ordered' then
    raise exception using errcode = '23514',
      constraint = 'purchase_orders_ordered_only',
      message = 'Yalnız verilmiş ve kapanmamış sipariş teslim alınabilir.';
  end if;
  for v_line in select * from public.stock_batch_lines(p_lines) loop
    v_quantity := (v_line.line ->> 'quantity')::numeric;
    update public.purchase_order_lines l
      set received_quantity = l.received_quantity + v_quantity
      where l.order_id = p_order_id and l.product_id = v_line.product_id
        and l.received_quantity + v_quantity <= l.quantity;
    if not found then
      raise exception using errcode = '23514',
        constraint = 'purchase_order_lines_received_valid',
        message = 'Teslim alınan miktar siparişte kalan miktarı aşıyor.',
        detail = json_build_object('productId', v_line.product_id)::text;
    end if;
    perform public.record_batch_line(p_request_id, v_line.product_id, 'in', v_quantity,
      'Sipariş #' || v_order.number || ' teslimatı');
  end loop;
  status := 'ordered';
  if not exists (select 1 from public.purchase_order_lines l
                 where l.order_id = p_order_id and l.received_quantity < l.quantity) then
    status := 'received';
    update public.purchase_orders o set status = 'received', closed_at = now()
      where o.id = p_order_id;
  end if;
  return next;
end;
$function$;

revoke all on function
  public.claim_stock_batch(uuid, text, jsonb),
  public.stock_batch_lines(jsonb),
  public.record_batch_line(uuid, uuid, text, numeric, text),
  public.record_stock_batch(uuid, text, jsonb, text),
  public.record_stock_count(uuid, jsonb, text),
  public.save_purchase_order(uuid, uuid, date, text, jsonb),
  public.set_purchase_order_status(uuid, text),
  public.receive_purchase_order(uuid, uuid, jsonb)
  from public, anon, authenticated, service_role;
grant execute on function
  public.record_stock_batch(uuid, text, jsonb, text),
  public.record_stock_count(uuid, jsonb, text),
  public.save_purchase_order(uuid, uuid, date, text, jsonb),
  public.set_purchase_order_status(uuid, text),
  public.receive_purchase_order(uuid, uuid, jsonb)
  to authenticated;

comment on table public.stock_batches is
  'Çoklu giriş/çıkış, sayım ve teslim almanın istek kimliği ve içeriği. İstemciye kapalıdır.';
comment on table public.purchase_orders is
  'Satın alma siparişi: draft, ordered, received, cancelled. Yalnız işlevlerle değişir.';
comment on column public.products.purchase_price is 'Birim alış fiyatı, kuruş.';
comment on column public.products.sale_price is 'Birim satış fiyatı, kuruş.';
