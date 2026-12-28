import "server-only";
import type { PoolClient } from "pg";
import { pools } from "./pools";

export class AccessDenied extends Error {}

// Token comes only from Better Auth. SET LOCAL and queries share one client.
// Each operation rechecks DB permission after logout or permission removal.
export async function withAdminTransaction<T>(
  token: string,
  operation: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pools().app.connect();
  let discard = false;
  // The pool listens only to idle clients. When PostgreSQL stops during an
  // operation, this one also emits an error that nobody else would handle.
  const lost = () => {
    discard = true;
  };
  client.on("error", lost);
  try {
    await client.query("begin");
    await client.query(
      "select set_config('stockmind.session_token', $1, true)",
      [token],
    );
    const { rows } = await client.query<{ allowed: boolean }>(
      "select public.is_allowed_admin() as allowed",
    );
    if (rows[0]?.allowed !== true) throw new AccessDenied();
    const result = await operation(client);
    await client.query("commit");
    return result;
  } catch (error) {
    try {
      await client.query("rollback");
    } catch {
      discard = true;
    }
    throw error;
  } finally {
    client.off("error", lost);
    client.release(discard);
  }
}
