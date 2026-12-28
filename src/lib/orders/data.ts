import "server-only";
import { withAdminTransaction } from "@/lib/db/admin-transaction";
import { PAGE_SIZE } from "@/lib/lists/params";
import type { OrderFigures, OrderStatus } from "./view";

export type OrderRow = OrderFigures & {
  id: string;
  number: number;
  supplier: string;
  createdAt: string;
  lines: number;
  /** Kuruş; null when a line has no price. */
  total: number | null;
};
export type OrderLine = {
  productId: string;
  name: string;
  sku: string;
  shelf: string | null;
  archived: boolean;
  quantity: number;
  received: number;
  unitPrice: number | null;
};
export type OrderDetail = OrderRow & {
  supplierId: string;
  contact: string | null;
  phone: string | null;
  email: string | null;
  note: string | null;
  revision: number;
  orderedAt: string | null;
  closedAt: string | null;
  items: OrderLine[];
};

export const TODAY = "(now() at time zone 'Europe/Istanbul')::date";

const COLUMNS = `o.id, o.number, o.status, s.name as supplier,
  o.created_at::text as "createdAt",
  to_char(o.expected_on, 'YYYY-MM-DD') as "expectedOn",
  l.lines, l.quantity, l.received, l.total`;
const SOURCES = `public.purchase_orders o
  join public.suppliers s on s.id = o.supplier_id
  cross join lateral (
    select count(*)::integer as lines,
      coalesce(sum(quantity), 0)::float8 as quantity,
      coalesce(sum(received_quantity), 0)::float8 as received,
      case when bool_and(unit_price is not null)
        then sum(quantity * unit_price)::float8 end as total
    from public.purchase_order_lines where order_id = o.id) l`;

export function listOrders(
  token: string,
  status: OrderStatus | null,
  supplierId: string | null,
  page: number,
) {
  return withAdminTransaction(token, async (client) => {
    const { rows: counted } = await client.query<{
      today: string;
      total: number;
      all: number;
    }>(
      `select to_char(${TODAY}, 'YYYY-MM-DD') as today,
         count(*) filter (where ($1::text is null or status = $1)
           and ($2::uuid is null or supplier_id = $2))::integer as total,
         count(*)::integer as all
       from public.purchase_orders`,
      [status, supplierId],
    );
    const { today, total, all } = counted[0];
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const shown = Math.min(page, pages);
    const { rows } = await client.query<OrderRow>(
      `select ${COLUMNS} from ${SOURCES}
       where ($1::text is null or o.status = $1)
         and ($2::uuid is null or o.supplier_id = $2)
       order by o.created_at desc, o.id desc limit $3 offset $4`,
      [status, supplierId, PAGE_SIZE, (shown - 1) * PAGE_SIZE],
    );
    return { today, total, all, pages, page: shown, orders: rows };
  });
}

export function getOrder(token: string, id: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<OrderDetail & { today: string }>(
      `select ${COLUMNS}, to_char(${TODAY}, 'YYYY-MM-DD') as today,
         o.supplier_id as "supplierId", o.revision, s.contact, s.phone, s.email, o.note,
         o.ordered_at::text as "orderedAt", o.closed_at::text as "closedAt"
       from ${SOURCES} where o.id = $1`,
      [id],
    );
    if (!rows[0]) return null;
    const { rows: items } = await client.query<OrderLine>(
      `select p.id as "productId", p.name, p.sku, p.shelf,
         p.archived_at is not null as archived,
         l.quantity::integer as quantity,
         l.received_quantity::integer as received,
         l.unit_price::integer as "unitPrice"
       from public.purchase_order_lines l
       join public.products p on p.id = l.product_id
       where l.order_id = $1 order by p.name, p.id`,
      [id],
    );
    return { ...rows[0], items };
  });
}

/** Items on their way, by product id. Drafts are not on their way. */
export function readOnOrder(token: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<{ id: string; quantity: number }>(
      `select l.product_id as id,
         sum(l.quantity - l.received_quantity)::float8 as quantity
       from public.purchase_order_lines l
       join public.purchase_orders o on o.id = l.order_id
       where o.status = 'ordered' group by l.product_id`,
    );
    return new Map(rows.map(({ id, quantity }) => [id, quantity]));
  });
}

export function saveOrder(
  token: string,
  id: string,
  order: {
    supplierId: string;
    expectedOn: string | null;
    note: string | null;
    lines: { productId: string; quantity: number; unitPrice: number | null }[];
    revision: number;
    place: boolean;
  },
) {
  return withAdminTransaction(token, async (client) => {
    await client.query(
      "select public.save_purchase_order($1, $2, $3, $4, $5, $6, $7)",
      [
        id,
        order.supplierId,
        order.expectedOn,
        order.note,
        JSON.stringify(order.lines),
        order.revision,
        order.place,
      ],
    );
  });
}

/** Returns null when the order does not exist. */
export function setOrderStatus(
  token: string,
  id: string,
  status: "ordered" | "cancelled",
) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<{ status: OrderStatus | null }>(
      "select public.set_purchase_order_status($1, $2) as status",
      [id, status],
    );
    return rows[0].status;
  });
}

export function receiveOrder(
  token: string,
  requestId: string,
  id: string,
  lines: { productId: string; quantity: number }[],
) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<{
      status: OrderStatus;
      replayed: boolean;
    }>(
      "select status, replayed from public.receive_purchase_order($1, $2, $3)",
      [requestId, id, JSON.stringify(lines)],
    );
    return rows[0];
  });
}
