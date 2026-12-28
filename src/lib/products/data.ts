import "server-only";
import type { PoolClient } from "pg";
import { withAdminTransaction } from "@/lib/db/admin-transaction";
import { PAGE_SIZE } from "@/lib/lists/params";
import type { ProductFilter } from "./filter";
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

/** The one definition of critical stock, for `products p`. Equality counts. */
export const IS_CRITICAL =
  "p.archived_at is null and p.current_stock <= p.minimum_stock";

/** Text ($1) and category ($2) of a filter, for `products p`; null means any. */
export const MATCHES_SEARCH = `($1::text is null
  or strpos(public.search_text(p.name), public.search_text($1)) > 0
  or strpos(public.search_text(p.sku), public.search_text($1)) > 0)
  and ($2::uuid is null or p.category_id = $2)`;

export type ProductPage = {
  products: ProductRow[];
  active: number;
  archived: number;
  page: number;
  pages: number;
};

/**
 * One page of the matching products, active ones first. The id makes the order
 * of equal names fixed; without it a row could repeat on the next page.
 * One statement counts and reads, and a page past the end becomes the last one.
 */
export function listProducts(
  token: string,
  { search, categoryId, critical }: ProductFilter,
  page: number,
  size = PAGE_SIZE,
) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<
      Omit<ProductPage, "products"> & { product: ProductRow | null }
    >(
      `with matching as (
         select p.id, p.name, p.sku, p.category_id, p.current_stock,
           p.minimum_stock, p.archived_at is not null as archived
         from public.products p
         where ${MATCHES_SEARCH}
           and (not $3::boolean or (${IS_CRITICAL}))
       ), counted as (
         select count(*) filter (where not archived)::integer as active,
           count(*) filter (where archived)::integer as archived,
           greatest(1, ceil(count(*) / $5::numeric))::integer as pages
         from matching
       )
       select counted.*, least($4::integer, counted.pages) as page,
         case when m.id is not null then json_build_object(
           'id', m.id, 'name', m.name, 'sku', m.sku, 'category', c.name,
           'currentStock', m.current_stock, 'minimumStock', m.minimum_stock,
           'archived', m.archived) end as product
       from counted
       left join lateral (
         select * from matching order by archived, name, id
         limit $5::integer
         offset (least($4::integer, counted.pages) - 1) * $5::integer) m on true
       left join public.categories c on c.id = m.category_id
       order by m.archived, m.name, m.id`,
      [search, categoryId, critical, page, size],
    );
    return {
      ...rows[0],
      products: rows.flatMap(({ product }) => product ?? []),
    } as ProductPage;
  });
}

/** For the message after adding: the new product may be on any page. */
export function getProductLabel(token: string, id: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<{ name: string; sku: string }>(
      "select name, sku from public.products where id = $1",
      [id],
    );
    return rows[0] ?? null;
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
