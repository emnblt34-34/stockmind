import "server-only";
import { withAdminTransaction } from "@/lib/db/admin-transaction";
import type { MovementInput, MovementType } from "./input";

export type MovementProduct = {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  hasMovements: boolean;
};

/** Archived products take no movements, so they are not offered. */
export function listMovementProducts(token: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<MovementProduct>(
      `select p.id, p.name, p.sku, p.current_stock::integer as "currentStock",
         exists (select 1 from public.stock_movements m
                 where m.product_id = p.id) as "hasMovements"
       from public.products p
       where p.archived_at is null
       order by p.name, p.id`,
    );
    return rows;
  });
}

export const HISTORY_SIZE = 25;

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

/**
 * The newest movements of all products, archived ones included.
 * The stock after a movement is the current stock without the later movements;
 * one statement reads both, so a simultaneous save cannot mix them up.
 */
export function listRecentMovements(token: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<MovementRow & { total: number }>(
      `select m.id, m.occurred_at as "occurredAt",
         p.name as "productName", p.sku,
         m.movement_type as type, m.quantity::integer as quantity,
         (p.current_stock - later.change)::integer as "stockAfter",
         m.reason, a.email as actor,
         (select count(*)::integer from public.stock_movements) as total
       from (select * from public.stock_movements
             order by occurred_at desc, id desc limit $1) m
       join public.products p on p.id = m.product_id
       left join public.list_movement_actors() a on a.user_id = m.created_by
       cross join lateral (
         select coalesce(sum(
           public.stock_movement_sign(l.movement_type) * l.quantity), 0) as change
         from public.stock_movements l
         where l.product_id = m.product_id
           and (l.occurred_at, l.id) > (m.occurred_at, m.id)) later
       order by m.occurred_at desc, m.id desc`,
      [HISTORY_SIZE],
    );
    return { movements: rows as MovementRow[], total: rows[0]?.total ?? 0 };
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
