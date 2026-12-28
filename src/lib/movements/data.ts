import "server-only";
import { withAdminTransaction } from "@/lib/db/admin-transaction";
import { PAGE_SIZE } from "@/lib/lists/params";
import type { MovementFilter } from "./filter";
import type { MovementInput, MovementType } from "./input";

export type MovementProduct = {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  hasMovements: boolean;
  archived: boolean;
};

/**
 * All products, or only the one with this id. Archived products take no
 * movements, but their history can be filtered.
 */
export function listMovementProducts(token: string, id: string | null = null) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<MovementProduct>(
      `select p.id, p.name, p.sku, p.current_stock::integer as "currentStock",
         exists (select 1 from public.stock_movements m
                 where m.product_id = p.id) as "hasMovements",
         p.archived_at is not null as archived
       from public.products p
       where $1::uuid is null or p.id = $1
       order by p.name, p.id`,
      [id],
    );
    return rows;
  });
}

export type MovementRow = {
  id: string;
  occurredAt: Date;
  productName: string;
  sku: string;
  type: MovementType;
  quantity: number;
  stockAfter: number;
  reason: string | null;
  actor: string | null;
};

export type MovementPage = {
  movements: MovementRow[];
  /** Matching movements in this list, and those saved after it was opened. */
  total: number;
  newer: number;
  page: number;
  pages: number;
  /** The newest movement of the list; the other pages are counted from it. */
  newestId: string | null;
};

// $1-$4 are the values of MovementFilter. A day starts at 00:00 in Türkiye.
const MATCHES = `($1::uuid is null or m.product_id = $1)
  and ($2::text is null or m.movement_type = $2)
  and ($3::date is null
    or m.occurred_at >= $3::date::timestamp at time zone 'Europe/Istanbul')
  and ($4::date is null
    or m.occurred_at < ($4::date + 1)::timestamp at time zone 'Europe/Istanbul')`;

/**
 * One page of the matching movements, newest first; the id fixes the order of
 * equal times. Movements are only ever added at the top, so every page is
 * counted from the same newest movement: a save between two pages would
 * otherwise push a row onto the next page and show it twice.
 *
 * The stock after a movement is the current stock without the later movements of
 * that product. Those are read without the filter, or the stock would be wrong.
 * One statement reads everything, so a simultaneous save cannot mix it up.
 */
export function listMovements(
  token: string,
  filter: MovementFilter,
  page: number,
  newestId: string | null,
  size = PAGE_SIZE,
) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<
      Omit<MovementPage, "movements"> & MovementRow
    >(
      `with newest as (
         select occurred_at, id from public.stock_movements
         where id = coalesce(
           (select id from public.stock_movements where id = $6::uuid),
           (select m.id from public.stock_movements m where ${MATCHES}
            order by m.occurred_at desc, m.id desc limit 1))
       ), counted as (
         select n.id as "newestId",
           count(m.id) filter (where (m.occurred_at, m.id) <= (n.occurred_at, n.id)
             )::integer as total,
           count(m.id) filter (where (m.occurred_at, m.id) > (n.occurred_at, n.id)
             )::integer as newer
         from (select 1) one
         left join newest n on true
         left join public.stock_movements m on n.id is not null and ${MATCHES}
         group by n.id
       ), paged as (
         select counted.*, pages, least($5::integer, pages) as page
         from counted, lateral (
           select greatest(1, ceil(total / $7::numeric))::integer as pages) p
       ), shown as materialized (
         select m.* from public.stock_movements m
         where ${MATCHES}
           and (m.occurred_at, m.id) <= (select occurred_at, id from newest)
         order by m.occurred_at desc, m.id desc
         limit $7::integer offset (select (page - 1) * $7::integer from paged)
       ), later as (
         select l.id, sum(public.stock_movement_sign(l.movement_type) * l.quantity)
           over (partition by l.product_id order by l.occurred_at desc, l.id desc
                 rows unbounded preceding) as change
         from (select product_id, min(occurred_at) as since
               from shown group by product_id) s
         join public.stock_movements l
           on l.product_id = s.product_id and l.occurred_at >= s.since
       )
       select paged.*, m.id, m.occurred_at as "occurredAt",
         p.name as "productName", p.sku,
         m.movement_type as type, m.quantity::integer as quantity,
         (p.current_stock - later.change
           + public.stock_movement_sign(m.movement_type) * m.quantity
         )::integer as "stockAfter",
         m.reason, a.email as actor
       from paged
       left join shown m on true
       left join later on later.id = m.id
       left join public.products p on p.id = m.product_id
       left join public.list_movement_actors() a on a.user_id = m.created_by
       order by m.occurred_at desc, m.id desc`,
      [
        filter.productId,
        filter.type,
        filter.firstDay,
        filter.lastDay,
        page,
        newestId,
        size,
      ],
    );
    const { total, newer, pages, page: current, newestId: newest } = rows[0];
    return {
      movements: rows.filter((row) => row.id !== null),
      total,
      newer,
      pages,
      page: current,
      newestId: newest,
    } satisfies MovementPage;
  });
}

/**
 * The database function writes the movement and the balance together.
 * Repeating a request id with the same content only reports the current stock.
 */
export function recordMovement(
  token: string,
  requestId: string,
  { productId, type, quantity, reason }: MovementInput,
) {
  return withAdminTransaction(token, async (client) => {
    const result = await client.query<{ stock: number; replayed: boolean }>(
      `select stock_after::integer as stock, replayed
       from public.record_stock_movement($1, $2, $3, $4, $5)`,
      [requestId, productId, type, quantity, reason],
    );
    const product = await client.query<{ name: string; sku: string }>(
      "select name, sku from public.products where id = $1",
      [productId],
    );
    return { ...result.rows[0], ...product.rows[0] };
  });
}
