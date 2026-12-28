import "server-only";
import type { PoolClient } from "pg";
import { withAdminTransaction } from "@/lib/db/admin-transaction";
import type { ProductInput } from "./input";

export type ProductRow = {
  id: string;
  name: string;
  sku: string;
  category: string;
  currentStock: number;
  minimumStock: number;
  archived: boolean;
};
export type CategoryOption = { id: string; name: string };
export type ProductDetail = ProductInput & {
  id: string;
  currentStock: number;
  archivedAt: Date | null;
};

/** Active products first. Search and paging belong to D10. */
export function listProducts(token: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<ProductRow>(
      `select p.id, p.name, p.sku, c.name as category,
         p.current_stock::integer as "currentStock",
         p.minimum_stock::integer as "minimumStock",
         p.archived_at is not null as archived
       from public.products p
       join public.categories c on c.id = p.category_id
       order by p.archived_at is not null, p.name, p.id`,
    );
    return rows;
  });
}

async function categoryOptions(client: PoolClient) {
  const { rows } = await client.query<CategoryOption>(
    "select id, name from public.categories order by name, id",
  );
  return rows;
}

export function listCategoryOptions(token: string) {
  return withAdminTransaction(token, categoryOptions);
}

/** Returns null when the product does not exist. */
export function getProductForEdit(token: string, id: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<ProductDetail>(
      `select id, name, sku, category_id as "categoryId",
         minimum_stock::integer as "minimumStock",
         lead_time_days::integer as "leadTimeDays",
         safety_days::integer as "safetyDays",
         current_stock::integer as "currentStock",
         archived_at as "archivedAt"
       from public.products where id = $1`,
      [id],
    );
    if (!rows[0]) return null;
    return { product: rows[0], categories: await categoryOptions(client) };
  });
}

const values = (product: ProductInput) => [
  product.categoryId,
  product.sku,
  product.name,
  product.minimumStock,
  product.leadTimeDays,
  product.safetyDays,
];

export function createProduct(token: string, product: ProductInput) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<{ id: string }>(
      `insert into public.products
         (category_id, sku, name, minimum_stock, lead_time_days, safety_days)
       values ($1, $2, $3, $4, $5, $6) returning id`,
      values(product),
    );
    return rows[0].id;
  });
}

/** Returns false when the product does not exist. */
export function updateProduct(
  token: string,
  id: string,
  product: ProductInput,
) {
  return withAdminTransaction(token, async (client) => {
    const result = await client.query(
      `update public.products set category_id = $1, sku = $2, name = $3,
         minimum_stock = $4, lead_time_days = $5, safety_days = $6
       where id = $7`,
      [...values(product), id],
    );
    return result.rowCount === 1;
  });
}

/** Repeating an archive request keeps the first archive time. */
export function setProductArchived(
  token: string,
  id: string,
  archived: boolean,
) {
  return withAdminTransaction(token, async (client) => {
    const result = await client.query(
      `update public.products
       set archived_at = case when $2::boolean then coalesce(archived_at, now()) end
       where id = $1`,
      [id, archived],
    );
    return result.rowCount === 1;
  });
}
