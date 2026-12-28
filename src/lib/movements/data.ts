import "server-only";
import { withAdminTransaction } from "@/lib/db/admin-transaction";
import type { MovementInput } from "./input";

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
