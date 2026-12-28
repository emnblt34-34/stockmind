-- Güvenlik incelemesinin iki bulgusu.

-- 1. İşlevlerin arama yolu. Yol boşken PostgreSQL tür adlarını önce oturumun geçici
-- şemasında arar; doğrudan SQL çalıştırabilen biri orada sahte bir "uuid" türü açıp
-- işlevin yetkisiyle kod çalıştırabilirdi. pg_temp açıkça sona yazılınca sıra değişir.
do $block$
declare
  v_function regprocedure;
begin
  for v_function in
    select p.oid::regprocedure from pg_catalog.pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proowner = (select r.oid from pg_catalog.pg_roles r where r.rolname = current_user)
      and p.proconfig @> array['search_path=""']
  loop
    execute format('alter function %s set search_path = pg_catalog, pg_temp', v_function);
  end loop;
end;
$block$;

-- 2. Aynı taslak iki sekmede açıkken eski sekme yenisini sessizce eziyordu. Kayıt artık
-- hangi sürümü değiştirdiğini söyler. "Verildi" işareti de aynı işlemde yazılır.
alter table public.purchase_orders
  add column revision integer not null default 1;

drop function public.save_purchase_order(uuid, uuid, date, text, jsonb);

-- p_revision: formun açıldığı sürüm; yeni siparişte 0.
create function public.save_purchase_order(
  p_order_id uuid, p_supplier_id uuid, p_expected_on date, p_note text, p_lines jsonb,
  p_revision integer, p_place boolean
)
returns integer
language plpgsql
volatile
security definer
set search_path = pg_catalog, pg_temp
as $function$
declare
  v_order public.purchase_orders;
  v_new boolean;
  v_same boolean;
begin
  if public.is_allowed_admin() is not true then
    raise exception using errcode = '42501', message = 'Sipariş için yetki yok.';
  end if;
  insert into public.purchase_orders (id, supplier_id, expected_on, note, created_by)
    values (p_order_id, p_supplier_id, p_expected_on, p_note, auth.uid())
    on conflict (id) do nothing;
  v_new := found;
  select * into v_order from public.purchase_orders o where o.id = p_order_id for update;
  if not v_new then
    -- Yanıtı kaybolan kaydın tekrarı aynı içeriği taşır ve reddedilmez.
    v_same := row(v_order.supplier_id, v_order.expected_on, v_order.note)
        is not distinct from row(p_supplier_id, p_expected_on, p_note)
      and not exists (
        select 1 from public.stock_batch_lines(p_lines) n
        full join (select l.product_id, l.quantity, l.unit_price
                   from public.purchase_order_lines l where l.order_id = p_order_id) s
          on s.product_id = n.product_id
        where s.product_id is null or n.product_id is null
          or s.quantity is distinct from (n.line ->> 'quantity')::numeric
          or s.unit_price is distinct from (n.line ->> 'unitPrice')::numeric);
    if v_order.status = 'ordered' and p_place is true and v_same then
      return v_order.number;
    end if;
    if v_order.status <> 'draft' then
      raise exception using errcode = '23514',
        constraint = 'purchase_orders_draft_only',
        message = 'Yalnız taslak sipariş değiştirilebilir.';
    end if;
    if v_order.revision is distinct from p_revision and not v_same then
      raise exception using errcode = '23514',
        constraint = 'purchase_orders_revision_current',
        message = 'Taslak bu arada başka bir yerde değişti.';
    end if;
    if not v_same then
      update public.purchase_orders o
        set supplier_id = p_supplier_id, expected_on = p_expected_on, note = p_note,
          revision = o.revision + 1
        where o.id = p_order_id;
      delete from public.purchase_order_lines l where l.order_id = p_order_id;
    end if;
  end if;
  if v_new or not v_same then
    insert into public.purchase_order_lines (order_id, product_id, quantity, unit_price)
      select p_order_id, l.product_id, (l.line ->> 'quantity')::numeric,
        (l.line ->> 'unitPrice')::numeric
      from public.stock_batch_lines(p_lines) l;
  end if;
  if p_place is true then
    perform public.set_purchase_order_status(p_order_id, 'ordered');
  end if;
  return v_order.number;
end;
$function$;

revoke all on function
  public.save_purchase_order(uuid, uuid, date, text, jsonb, integer, boolean)
  from public, anon, authenticated, service_role;
grant execute on function
  public.save_purchase_order(uuid, uuid, date, text, jsonb, integer, boolean)
  to authenticated;

comment on column public.purchase_orders.revision is
  'Taslağın sürümü; eski bir ekranın yeni kaydı ezmesini önler.';
