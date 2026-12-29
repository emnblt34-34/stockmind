-- Fatura kaydı: alış ve satış. Resmî e-Fatura değildir; işletmenin kendi takibidir.
-- İstenirse stok aynı işlemde, yine yalnız record_stock_movement ile değişir.
create table public.invoices (
  id uuid primary key,
  kind text not null check (kind in ('purchase', 'sale')),
  number text not null,
  party text not null,
  issued_on date not null,
  note text,
  moves_stock boolean not null,
  created_by uuid not null references public.allowed_users (user_id) on delete restrict,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  constraint invoices_number_valid check (
    number = btrim(number) and char_length(number) between 1 and 40
  ),
  constraint invoices_party_valid check (
    party = btrim(party) and char_length(party) between 1 and 150
  ),
  constraint invoices_note_valid check (
    note is null or (note = btrim(note) and char_length(note) between 1 and 500)
  ),
  constraint invoices_day_valid check (
    issued_on between date '2000-01-01' and date '2100-12-31'
  )
);
-- Aynı fatura iki kez girilemez. Alışta numarayı firma verir, bu yüzden firma da
-- karşılaştırılır; satışta numara işletmenindir. İptal edilen numara yeniden girilebilir.
create unique index invoices_purchase_number_key
  on public.invoices (lower(party), lower(number))
  where kind = 'purchase' and cancelled_at is null;
create unique index invoices_sale_number_key
  on public.invoices (lower(number)) where kind = 'sale' and cancelled_at is null;
create index invoices_day_idx on public.invoices (issued_on desc, created_at desc, id);
create index invoices_actor_idx on public.invoices (created_by);

-- Birim fiyat KDV hariç kuruştur.
create table public.invoice_lines (
  invoice_id uuid not null references public.invoices (id) on delete restrict,
  product_id uuid not null references public.products (id) on delete restrict,
  quantity numeric not null,
  unit_price numeric not null,
  vat_rate numeric not null,
  primary key (invoice_id, product_id),
  constraint invoice_lines_quantity_valid check (
    quantity between 1 and 2147483647 and quantity = trunc(quantity)
  ),
  constraint invoice_lines_price_valid check (
    unit_price between 0 and 2147483647 and unit_price = trunc(unit_price)
  ),
  constraint invoice_lines_total_valid check (quantity * unit_price <= 100000000000000),
  constraint invoice_lines_vat_valid check (vat_rate in (0, 1, 10, 20))
);
create index invoice_lines_product_idx on public.invoice_lines (product_id);

alter table public.invoices enable row level security;
alter table public.invoice_lines enable row level security;
revoke all privileges on table public.invoices, public.invoice_lines
  from public, anon, authenticated, service_role;
grant select on table public.invoices, public.invoice_lines to authenticated;
create policy invoices_admin_read on public.invoices
  for select to authenticated using ((select public.is_allowed_admin()));
create policy invoice_lines_admin_read on public.invoice_lines
  for select to authenticated using ((select public.is_allowed_admin()));

alter table public.stock_batches drop constraint stock_batches_kind_check;
alter table public.stock_batches add constraint stock_batches_kind_check
  check (kind in ('movements', 'count', 'receipt', 'invoice'));

-- Fatura ve stok birlikte yazılır ya da hiçbiri. p_id aynı zamanda istek kimliğidir.
create function public.save_invoice(
  p_id uuid, p_kind text, p_number text, p_party text, p_issued_on date, p_note text,
  p_moves_stock boolean, p_lines jsonb
)
returns boolean
language plpgsql
volatile
security definer
set search_path = pg_catalog, pg_temp
as $function$
declare
  v_line record;
begin
  if public.is_allowed_admin() is not true then
    raise exception using errcode = '42501', message = 'Fatura için yetki yok.';
  end if;
  if public.claim_stock_batch(p_id, 'invoice', jsonb_build_object(
    'kind', p_kind, 'number', p_number, 'party', p_party, 'day', p_issued_on,
    'note', p_note, 'stock', p_moves_stock, 'lines', p_lines)) then
    return true;
  end if;
  insert into public.invoices (id, kind, number, party, issued_on, note, moves_stock, created_by)
    values (p_id, p_kind, p_number, p_party, p_issued_on, p_note, p_moves_stock, auth.uid());
  for v_line in select * from public.stock_batch_lines(p_lines) loop
    insert into public.invoice_lines (invoice_id, product_id, quantity, unit_price, vat_rate)
      values (p_id, v_line.product_id, (v_line.line ->> 'quantity')::numeric,
        (v_line.line ->> 'unitPrice')::numeric, (v_line.line ->> 'vatRate')::numeric);
    if p_moves_stock then
      perform public.record_batch_line(p_id, v_line.product_id,
        case when p_kind = 'purchase' then 'in' else 'out' end,
        (v_line.line ->> 'quantity')::numeric,
        case when p_kind = 'purchase' then 'Alış' else 'Satış' end
          || ' faturası ' || p_number || ' · ' || p_party);
    end if;
  end loop;
  return false;
end;
$function$;

-- Fatura silinmez, iptal edilir. Stoğu değiştirdiyse ters düzeltme hareketi yazılır.
create function public.cancel_invoice(p_id uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = pg_catalog, pg_temp
as $function$
declare
  v_invoice public.invoices;
  v_line record;
begin
  if public.is_allowed_admin() is not true then
    raise exception using errcode = '42501', message = 'Fatura için yetki yok.';
  end if;
  select * into v_invoice from public.invoices i where i.id = p_id for update;
  if not found then return false; end if;
  if v_invoice.cancelled_at is not null then return true; end if;
  if v_invoice.moves_stock then
    for v_line in select l.product_id, l.quantity from public.invoice_lines l
      where l.invoice_id = p_id order by l.product_id loop
      perform public.record_batch_line(md5('iptal:' || p_id::text)::uuid, v_line.product_id,
        case when v_invoice.kind = 'purchase' then 'adjustment_out' else 'adjustment_in' end,
        v_line.quantity, 'Fatura iptali ' || v_invoice.number || ' · ' || v_invoice.party);
    end loop;
  end if;
  update public.invoices i set cancelled_at = now() where i.id = p_id;
  return true;
end;
$function$;

revoke all on function
  public.save_invoice(uuid, text, text, text, date, text, boolean, jsonb),
  public.cancel_invoice(uuid)
  from public, anon, authenticated, service_role;
grant execute on function
  public.save_invoice(uuid, text, text, text, date, text, boolean, jsonb),
  public.cancel_invoice(uuid)
  to authenticated;

comment on table public.invoices is
  'Alış ve satış faturası kaydı. Resmî e-Fatura değildir. Yalnız işlevlerle değişir.';
