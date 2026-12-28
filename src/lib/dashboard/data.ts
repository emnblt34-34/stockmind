import "server-only";
import { withAdminTransaction } from "@/lib/db/admin-transaction";
import type { MovementType } from "@/lib/movements/input";
import { IS_CRITICAL } from "@/lib/products/data";
import type { DayTotal, Period } from "./view";

export type TopProduct = {
  id: string;
  name: string;
  sku: string;
  archived: boolean;
  quantity: number;
};
export type RecentMovement = {
  id: string;
  /** ISO 8601 with its offset. */
  occurredAt: string;
  name: string;
  sku: string;
  type: MovementType;
  quantity: number;
};
export type Dashboard = {
  readAt: Date;
  activeProducts: number;
  /** Items in active products; items left in archived ones are separate. */
  totalStock: number;
  archivedStock: number;
  critical: number;
  outOfStock: number;
  /** Every day of the period, also those without movements. */
  days: DayTotal[];
  /** Products with an issue in the period, and the first of them. */
  issuedProducts: number;
  topProducts: TopProduct[];
  recent: RecentMovement[];
};

const TOP = 5;

/**
 * One statement reads every figure, so a simultaneous save is either in all of
 * them or in none. The database adds up; only the totals leave it.
 *
 * A day starts at 00:00 in Türkiye. Opening stock and corrections are not
 * receipts or issues, so the chart and the product list leave them out.
 * Sums may pass the integer limit; float8 is exact far beyond any stock here.
 */
export function readDashboard(token: string, period: Period) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<Dashboard>(
      `with period as (
         select today - ($1::integer - 1) as first, today as last
         from (select (now() at time zone 'Europe/Istanbul')::date as today) t
       ), moved as materialized (
         select (m.occurred_at at time zone 'Europe/Istanbul')::date as day,
           m.product_id, m.movement_type as type, m.quantity
         from period, public.stock_movements m
         where m.movement_type in ('in', 'out')
           and m.occurred_at >= first::timestamp at time zone 'Europe/Istanbul'
           and m.occurred_at < (last + 1)::timestamp at time zone 'Europe/Istanbul'
       ), daily as (
         select d.day::date as day,
           coalesce(sum(quantity) filter (where type = 'in'), 0) as received,
           coalesce(sum(quantity) filter (where type = 'out'), 0) as issued
         from period
         cross join generate_series(first::timestamp, last, '1 day') as d(day)
         left join moved on moved.day = d.day
         group by d.day
       ), issued as (
         select product_id, sum(quantity) as quantity
         from moved where type = 'out' group by product_id
       ), stock as (
         select
           count(*) filter (where p.archived_at is null)::integer
             as "activeProducts",
           coalesce(sum(p.current_stock) filter (where p.archived_at is null), 0)
             ::float8 as "totalStock",
           coalesce(sum(p.current_stock) filter (where p.archived_at is not null), 0)
             ::float8 as "archivedStock",
           count(*) filter (where ${IS_CRITICAL})::integer as critical,
           count(*) filter (where p.archived_at is null and p.current_stock = 0)
             ::integer as "outOfStock"
         from public.products p
       )
       select now() as "readAt", stock.*,
         (select json_agg(json_build_object(
             'day', day, 'in', received, 'out', issued) order by day)
           from daily) as days,
         (select count(*)::integer from issued) as "issuedProducts",
         (select coalesce(json_agg(top), '[]') from (
           select p.id, p.name, p.sku, p.archived_at is not null as archived,
             i.quantity
           from issued i join public.products p on p.id = i.product_id
           order by i.quantity desc, p.name, p.id limit $2::integer) top
         ) as "topProducts",
         (select coalesce(json_agg(newest), '[]') from (
           select m.id, m.occurred_at as "occurredAt", p.name, p.sku,
             m.movement_type as type, m.quantity
           from public.stock_movements m
           join public.products p on p.id = m.product_id
           order by m.occurred_at desc, m.id desc limit $2::integer) newest
         ) as recent
       from stock`,
      [period, TOP],
    );
    return rows[0];
  });
}
