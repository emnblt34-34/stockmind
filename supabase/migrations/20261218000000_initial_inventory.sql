-- D Faz 3: yalnız veri modeli. Kullanıcı erişimi D4, stok RPC'leri D7-D9.
-- Supabase migration aracı bu dosyayı tek transaction içinde uygulamalıdır.
-- IF NOT EXISTS kullanılmaz: farklı bir mevcut şema sessizce kabul edilmez.

create table public.allowed_users (
  user_id uuid primary key references auth.users (id) on delete restrict,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint allowed_users_created_at_finite check (isfinite(created_at))
);

-- Geçmiş kullanıcı satırı korunur; ilk sürümde en fazla bir etkin yönetici.
create unique index allowed_users_one_active_idx
  on public.allowed_users (is_active) where is_active;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  constraint categories_name_valid check (
    name = btrim(name) and char_length(name) between 1 and 100
    and name !~ '^[[:space:]]*$'
  ),
  constraint categories_created_at_finite check (isfinite(created_at))
);

-- Harf karşılaştırması geliştirme DB'sinin lower/collation davranışını kullanır.
create unique index categories_name_key on public.categories (lower(name));

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  sku text not null,
  name text not null,
  -- numeric'in ölçeği sabitlenmez: 1.5 değeri tamsayıya yuvarlanmadan reddedilir.
  current_stock numeric not null default 0,
  minimum_stock numeric not null default 0,
  lead_time_days numeric not null default 0,
  safety_days numeric not null default 0,
  tracking_started_at timestamptz not null default now(),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  constraint products_sku_key unique (sku),
  constraint products_sku_canonical check (
    sku collate "C" ~ '^[A-Z0-9][A-Z0-9._-]{0,63}$'
  ),
  constraint products_name_valid check (
    name = btrim(name) and char_length(name) between 1 and 200
    and name !~ '^[[:space:]]*$'
  ),
  constraint products_stock_valid check (
    current_stock between 0 and 2147483647 and current_stock = trunc(current_stock)
  ),
  constraint products_minimum_valid check (
    minimum_stock between 0 and 2147483647 and minimum_stock = trunc(minimum_stock)
  ),
  constraint products_lead_time_valid check (
    lead_time_days between 0 and 2147483647 and lead_time_days = trunc(lead_time_days)
  ),
  constraint products_safety_days_valid check (
    safety_days between 0 and 2147483647 and safety_days = trunc(safety_days)
  ),
  constraint products_tracking_valid check (
    isfinite(tracking_started_at) and isfinite(created_at)
    and tracking_started_at <= created_at
  ),
  constraint products_archive_valid check (
    archived_at is null or (isfinite(archived_at) and archived_at >= created_at)
  )
);

create index products_category_idx on public.products (category_id);
create index products_active_name_idx on public.products (name, id)
  where archived_at is null;

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null,
  product_id uuid not null references public.products (id) on delete restrict,
  created_by uuid not null references public.allowed_users (user_id) on delete restrict,
  movement_type text not null,
  quantity numeric not null,
  reason text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint stock_movements_request_key unique (request_id),
  constraint stock_movements_type_valid check (
    movement_type in ('opening', 'in', 'out', 'adjustment_in', 'adjustment_out')
  ),
  constraint stock_movements_quantity_valid check (
    quantity between 1 and 2147483647 and quantity = trunc(quantity)
  ),
  constraint stock_movements_reason_valid check (
    reason is null or (
      reason = btrim(reason) and char_length(reason) between 1 and 1000
      and reason !~ '^[[:space:]]*$'
    )
  ),
  constraint stock_movements_adjustment_reason_required check (
    movement_type not in ('adjustment_in', 'adjustment_out') or reason is not null
  ),
  constraint stock_movements_time_valid check (
    isfinite(occurred_at) and isfinite(created_at) and occurred_at <= created_at
  )
);

create unique index stock_movements_one_opening_idx
  on public.stock_movements (product_id) where movement_type = 'opening';
create index stock_movements_product_time_idx
  on public.stock_movements (product_id, occurred_at desc, id desc);
create index stock_movements_time_idx
  on public.stock_movements (occurred_at desc, id desc);
create index stock_movements_actor_idx on public.stock_movements (created_by);

-- Salt şema koruması; giriş/çıkış veya bakiye güncelleme işlevi değildir.
create function public.reject_stock_movement_mutation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  raise exception using
    errcode = '23514',
    message = 'Geçmiş stok hareketi değiştirilemez veya silinemez; gerekçeli düzeltme ekleyin.';
end;
$function$;

create trigger stock_movements_immutable
before update or delete or truncate on public.stock_movements
for each statement execute function public.reject_stock_movement_mutation();

-- RLS tek başına yeterli kabul edilmez: mevcut otomatik grant'ler de kaldırılır.
-- Başka uygulama/extension nesnelerinin izinleri değiştirilmez.
alter table public.allowed_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.stock_movements enable row level security;

revoke all privileges on table
  public.allowed_users, public.categories, public.products, public.stock_movements
  from public, anon, authenticated, service_role;
revoke all privileges on function public.reject_stock_movement_mutation()
  from public, anon, authenticated, service_role;

comment on table public.allowed_users is
  'Önceden izin verilen yönetici; otomatik kayıt yok. D4 erişim politikaları bekleniyor.';
comment on column public.products.current_stock is
  'Adet. Başlangıç 0; D7-D9 atomik hareket işlemi dışında istemci yazma izni verilmez.';
comment on column public.products.tracking_started_at is
  'İzlemenin açık başlangıcı; ilk çıkıştan türetilmez. Raporlama Europe/Istanbul.';
comment on column public.products.sku is
  'Kanonik SKU: ASCII büyük harf/rakam ve . _ -; dış boşluk yok; en fazla 64 karakter.';
comment on column public.stock_movements.request_id is
  'İstek kimliği; unique tekrar kaydı engeller. Aynı içerik/çakışma yanıtı D7-D9 RPC sorumluluğu.';

-- Bilerek seed yok: yönetici hesabı veya geçmişten kopuk bakiye üretilmez.
