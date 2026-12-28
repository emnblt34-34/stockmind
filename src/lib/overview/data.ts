import "server-only";
import { addDays, trackedDays } from "@/lib/analysis/suggestion";
import type { DayTotal } from "@/lib/dashboard/view";
import { withAdminTransaction } from "@/lib/db/admin-transaction";
import type { MovementType } from "@/lib/movements/input";
import { TODAY } from "@/lib/orders/data";
import { IS_CRITICAL } from "@/lib/products/data";
import { ABC_DAYS, type ValuedProduct } from "./valuation";

export type Tasks = {
  categories: number;
  products: number;
  suppliers: number;
  movements: number;
  /** Active products whose stock was never entered. */
  untouched: number;
  critical: number;
  late: number;
  open: number;
  drafts: number;
  /** Cost of the stock in kuruş, and active products without a cost. */
  cost: number;
  unpriced: number;
};

export function readTasks(token: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<Tasks>(
      `select
         (select count(*)::integer from public.categories) as categories,
         (select count(*)::integer from public.suppliers) as suppliers,
         (select count(*)::integer from (
           select 1 from public.stock_movements limit 1) one) as movements,
         o.*, p.*
       from (select
           count(*) filter (where status = 'ordered' and expected_on < ${TODAY}
             )::integer as late,
           count(*) filter (where status = 'ordered')::integer as open,
           count(*) filter (where status = 'draft')::integer as drafts
         from public.purchase_orders) o,
       (select count(*)::integer as products,
           count(*) filter (where ${IS_CRITICAL})::integer as critical,
           count(*) filter (where p.current_stock = 0 and not exists (
             select 1 from public.stock_movements m where m.product_id = p.id)
             )::integer as untouched,
           coalesce(sum(p.current_stock * p.purchase_price), 0)::float8 as cost,
           count(*) filter (where p.purchase_price is null)::integer as unpriced
         from public.products p where p.archived_at is null) p`,
    );
    return rows[0];
  });
}

export function readValuation(token: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<{
      today: string;
      products: (Omit<ValuedProduct, "trackedDays"> & {
        trackingStart: string;
      })[];
    }>(
      `with issued as (
         select product_id,
           sum(quantity) filter (where occurred_at >=
             (${TODAY} - ${ABC_DAYS})::timestamp at time zone 'Europe/Istanbul')
             as quantity,
           max(occurred_at) as last
         from public.stock_movements where movement_type = 'out'
         group by product_id)
       select to_char(${TODAY}, 'YYYY-MM-DD') as today,
         (select coalesce(json_agg(json_build_object(
             'id', p.id, 'name', p.name, 'sku', p.sku, 'category', c.name,
             'stock', p.current_stock, 'purchasePrice', p.purchase_price,
             'salePrice', p.sale_price, 'issued', coalesce(i.quantity, 0),
             'lastIssue', to_char(i.last at time zone 'Europe/Istanbul',
               'YYYY-MM-DD'),
             'trackingStart', to_char(
               p.tracking_started_at at time zone 'Europe/Istanbul',
               'YYYY-MM-DD"T"HH24:MI:SS.US')
           ) order by p.name, p.id), '[]')
         from public.products p
         join public.categories c on c.id = p.category_id
         left join issued i on i.product_id = p.id
         where p.archived_at is null) as products`,
    );
    const { today, products } = rows[0];
    return {
      today,
      products: products.map(({ trackingStart, ...product }) => ({
        ...product,
        trackedDays: trackedDays(trackingStart, today),
      })),
    };
  });
}

export type ProductOverview = {
  id: string;
  name: string;
  sku: string;
  category: string;
  supplier: string | null;
  barcode: string | null;
  shelf: string | null;
  archived: boolean;
  stock: number;
  minimumStock: number;
  leadTimeDays: number;
  safetyDays: number;
  purchasePrice: number | null;
  salePrice: number | null;
  onOrder: number;
  today: string;
};
const HISTORY_DAYS = 30;

/** Returns null when the product does not exist. */
export function readProductOverview(token: string, id: string) {
  return withAdminTransaction(token, async (client) => {
    // One statement, so a simultaneous save cannot fall between stock and days.
    const { rows } = await client.query<
      ProductOverview & {
        moved: {
          day: string;
          type: MovementType;
          quantity: number;
          sign: number;
        }[];
      }
    >(
      `select p.id, p.name, p.sku, c.name as category, s.name as supplier,
         p.barcode, p.shelf, p.archived_at is not null as archived,
         p.current_stock::integer as stock,
         p.minimum_stock::integer as "minimumStock",
         p.lead_time_days::integer as "leadTimeDays",
         p.safety_days::integer as "safetyDays",
         p.purchase_price::integer as "purchasePrice",
         p.sale_price::integer as "salePrice",
         (select coalesce(sum(l.quantity - l.received_quantity), 0)::float8
          from public.purchase_order_lines l
          join public.purchase_orders o on o.id = l.order_id
          where o.status = 'ordered' and l.product_id = p.id) as "onOrder",
         to_char(${TODAY}, 'YYYY-MM-DD') as today,
         (select coalesce(json_agg(d), '[]') from (
           select to_char(occurred_at at time zone 'Europe/Istanbul',
               'YYYY-MM-DD') as day,
             movement_type as type, sum(quantity) as quantity,
             public.stock_movement_sign(movement_type) as sign
           from public.stock_movements where product_id = p.id
             and occurred_at >= (${TODAY} - ${HISTORY_DAYS - 1})::timestamp
               at time zone 'Europe/Istanbul'
           group by 1, 2) d) as moved
       from public.products p
       join public.categories c on c.id = p.category_id
       left join public.suppliers s on s.id = p.supplier_id
       where p.id = $1`,
      [id],
    );
    if (!rows[0]) return null;
    const { moved, ...product } = rows[0];
    // Backwards from the current stock: every day ends where the next began.
    const days: (DayTotal & { stock: number })[] = [];
    let stock = product.stock;
    for (let back = 0; back < HISTORY_DAYS; back += 1) {
      const day = addDays(product.today, -back);
      const own = moved.filter((item) => item.day === day);
      const sum = (type: MovementType) =>
        own.find((item) => item.type === type)?.quantity ?? 0;
      days.unshift({ day, in: sum("in"), out: sum("out"), stock });
      stock -= own.reduce(
        (total, item) => total + item.sign * item.quantity,
        0,
      );
    }
    return { product: product as ProductOverview, days };
  });
}
