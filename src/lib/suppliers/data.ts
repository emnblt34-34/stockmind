import "server-only";
import { withAdminTransaction } from "@/lib/db/admin-transaction";
import type { SupplierInput } from "./input";

export type Supplier = SupplierInput & {
  id: string;
  products: number;
  /** Orders that were given and are not complete yet. */
  openOrders: number;
  orders: number;
};

const COLUMNS = `s.id, s.name, s.contact, s.phone, s.email, s.note,
  (select count(*)::integer from public.products p
    where p.supplier_id = s.id and p.archived_at is null) as products,
  (select count(*)::integer from public.purchase_orders o
    where o.supplier_id = s.id and o.status = 'ordered') as "openOrders",
  (select count(*)::integer from public.purchase_orders o
    where o.supplier_id = s.id) as orders`;

export function listSuppliers(token: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<Supplier>(
      `select ${COLUMNS} from public.suppliers s order by s.name, s.id`,
    );
    return rows;
  });
}

export function getSupplier(token: string, id: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<Supplier>(
      `select ${COLUMNS} from public.suppliers s where s.id = $1`,
      [id],
    );
    return rows[0] ?? null;
  });
}

const values = (supplier: SupplierInput) => [
  supplier.name,
  supplier.contact,
  supplier.phone,
  supplier.email,
  supplier.note,
];

export function createSupplier(token: string, supplier: SupplierInput) {
  return withAdminTransaction(token, async (client) => {
    await client.query(
      `insert into public.suppliers (name, contact, phone, email, note)
       values ($1, $2, $3, $4, $5)`,
      values(supplier),
    );
  });
}

/** Returns false when the supplier does not exist. */
export function updateSupplier(
  token: string,
  id: string,
  supplier: SupplierInput,
) {
  return withAdminTransaction(token, async (client) => {
    const result = await client.query(
      `update public.suppliers
       set name = $1, contact = $2, phone = $3, email = $4, note = $5
       where id = $6`,
      [...values(supplier), id],
    );
    return result.rowCount === 1;
  });
}

export function deleteSupplier(token: string, id: string) {
  return withAdminTransaction(token, async (client) => {
    const result = await client.query(
      "delete from public.suppliers where id = $1",
      [id],
    );
    return result.rowCount === 1;
  });
}
