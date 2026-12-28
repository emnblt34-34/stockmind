import "server-only";
import { withAdminTransaction } from "@/lib/db/admin-transaction";

/**
 * The database function writes every line or none, and asks the same function
 * as a single movement. Repeating a request id reports, but does not record.
 */
export function recordBatch(
  token: string,
  requestId: string,
  type: "in" | "out",
  lines: { productId: string; quantity: number }[],
  reason: string | null,
) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<{ replayed: boolean }>(
      "select replayed from public.record_stock_batch($1, $2, $3, $4)",
      [requestId, type, JSON.stringify(lines), reason],
    );
    return { replayed: rows[0].replayed };
  });
}

export function recordCount(
  token: string,
  requestId: string,
  lines: { productId: string; expected: number; counted: number }[],
  reason: string,
) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<{
      difference: number;
      replayed: boolean;
    }>(
      `select difference::float8 as difference, replayed
       from public.record_stock_count($1, $2, $3)`,
      [requestId, JSON.stringify(lines), reason],
    );
    return {
      replayed: rows[0].replayed,
      changed: rows.filter((row) => row.difference !== 0).length,
      missing: -rows.reduce((sum, row) => sum + Math.min(0, row.difference), 0),
      extra: rows.reduce((sum, row) => sum + Math.max(0, row.difference), 0),
    };
  });
}
