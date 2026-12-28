import "server-only";
import { withAdminTransaction } from "@/lib/db/admin-transaction";
import { IS_CRITICAL, MATCHES_SEARCH } from "@/lib/products/data";
import { type AnalysisSource, analyze, WINDOW_DAYS } from "./suggestion";

/**
 * Every active product that matches, with its issues in the window.
 *
 * The database selects and adds up; the rules stay in `suggestion.ts`. All
 * matches are read, because the order and the result filter depend on them.
 * The window ends at 00:00 today in Türkiye, so today is not in it. Only `out`
 * is consumption: opening stock, receipts and corrections are not.
 */
export function readAnalysis(
  token: string,
  search: string | null,
  categoryId: string | null,
) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<{
      today: string;
      products: AnalysisSource[];
    }>(
      `with clock as (
         select (now() at time zone 'Europe/Istanbul')::date as today
       ), issued as (
         select m.product_id, sum(m.quantity) as quantity
         from clock, public.stock_movements m
         where m.movement_type = 'out'
           and m.occurred_at >=
             (today - $3::integer)::timestamp at time zone 'Europe/Istanbul'
           and m.occurred_at < today::timestamp at time zone 'Europe/Istanbul'
         group by m.product_id
       )
       select to_char(today, 'YYYY-MM-DD') as today,
         (select coalesce(json_agg(json_build_object(
             'id', p.id, 'name', p.name, 'sku', p.sku,
             'stock', p.current_stock, 'minimumStock', p.minimum_stock,
             'leadTimeDays', p.lead_time_days, 'safetyDays', p.safety_days,
             'critical', (${IS_CRITICAL}),
             'trackingStart', to_char(
               p.tracking_started_at at time zone 'Europe/Istanbul',
               'YYYY-MM-DD"T"HH24:MI:SS.US'),
             'issued', coalesce(i.quantity, 0)
           ) order by p.name, p.id), '[]')
         from public.products p left join issued i on i.product_id = p.id
         where p.archived_at is null and ${MATCHES_SEARCH}) as products
       from clock`,
      [search, categoryId, WINDOW_DAYS],
    );
    const { today, products } = rows[0];
    return {
      today,
      products: products.map((product) => analyze(product, today)),
    };
  });
}
