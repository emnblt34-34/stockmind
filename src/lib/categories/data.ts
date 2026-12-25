import "server-only";
import { withAdminTransaction } from "@/lib/db/admin-transaction";

export type Category = { id: string; name: string; productCount: number };

export function listCategories(token: string) {
  return withAdminTransaction(token, async (client) => {
    // Archived products also block deletion, so they are counted too.
    const { rows } = await client.query<Category>(
      `select c.id, c.name, count(p.id)::integer as "productCount"
       from public.categories c
       left join public.products p on p.category_id = c.id
       group by c.id
       order by c.name, c.id`,
    );
    return rows;
  });
}

export function createCategory(token: string, name: string) {
  return withAdminTransaction(token, async (client) => {
    await client.query("insert into public.categories(name) values ($1)", [
      name,
    ]);
  });
}

/** Returns false when the category no longer exists. */
export function renameCategory(token: string, id: string, name: string) {
  return withAdminTransaction(token, async (client) => {
    const result = await client.query(
      "update public.categories set name = $2 where id = $1",
      [id, name],
    );
    return result.rowCount === 1;
  });
}

/** Returns false when the category no longer exists. */
export function deleteCategory(token: string, id: string) {
  return withAdminTransaction(token, async (client) => {
    const result = await client.query(
      "delete from public.categories where id = $1",
      [id],
    );
    return result.rowCount === 1;
  });
}
