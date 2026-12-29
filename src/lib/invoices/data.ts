import "server-only";
import { withAdminTransaction } from "@/lib/db/admin-transaction";
import { PAGE_SIZE } from "@/lib/lists/params";
import { TODAY } from "@/lib/orders/data";
import type { InvoiceKind } from "./view";

export type InvoiceRow = {
  id: string;
  kind: InvoiceKind;
  number: string;
  party: string;
  day: string;
  cancelled: boolean;
  lines: number;
  /** Kuruş, with VAT. */
  gross: number;
};
export type InvoiceDetail = Omit<InvoiceRow, "lines" | "gross"> & {
  note: string | null;
  movesStock: boolean;
  items: {
    productId: string;
    name: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    vatRate: number;
  }[];
};

const COLUMNS = `i.id, i.kind, i.number, i.party,
  to_char(i.issued_on, 'YYYY-MM-DD') as day,
  i.cancelled_at is not null as cancelled`;

export function listInvoices(
  token: string,
  kind: InvoiceKind | null,
  page: number,
) {
  return withAdminTransaction(token, async (client) => {
    const { rows: counted } = await client.query<{
      total: number;
      all: number;
    }>(
      `select count(*) filter (where $1::text is null or kind = $1)::integer as total,
         count(*)::integer as all from public.invoices`,
      [kind],
    );
    const { total, all } = counted[0];
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const shown = Math.min(page, pages);
    const { rows } = await client.query<InvoiceRow>(
      `select ${COLUMNS}, l.lines, l.gross
       from public.invoices i
       cross join lateral (
         select count(*)::integer as lines,
           sum(quantity * unit_price
             + round(quantity * unit_price * vat_rate / 100))::float8 as gross
         from public.invoice_lines where invoice_id = i.id) l
       where $1::text is null or i.kind = $1
       order by i.issued_on desc, i.created_at desc, i.id
       limit $2 offset $3`,
      [kind, PAGE_SIZE, (shown - 1) * PAGE_SIZE],
    );
    return { invoices: rows, total, all, pages, page: shown };
  });
}

export function getInvoice(token: string, id: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<Omit<InvoiceDetail, "items">>(
      `select ${COLUMNS}, i.note, i.moves_stock as "movesStock"
       from public.invoices i where i.id = $1`,
      [id],
    );
    if (!rows[0]) return null;
    const { rows: items } = await client.query<InvoiceDetail["items"][number]>(
      `select p.id as "productId", p.name, p.sku,
         l.quantity::integer as quantity, l.unit_price::integer as "unitPrice",
         l.vat_rate::integer as "vatRate"
       from public.invoice_lines l
       join public.products p on p.id = l.product_id
       where l.invoice_id = $1 order by p.name, p.id`,
      [id],
    );
    return { ...rows[0], items };
  });
}

/** Today, and a free number for the next sales invoice as a suggestion. */
export function readInvoiceStart(token: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<{ today: string; next: string }>(
      `select to_char(${TODAY}, 'YYYY-MM-DD') as today,
         to_char(${TODAY}, '"SF-"YYYY"-"')
           || lpad((count(*) + 1)::text, 4, '0') as next
       from public.invoices where kind = 'sale'`,
    );
    return rows[0];
  });
}

/** Returns true when this very invoice had been saved before. */
export function saveInvoice(
  token: string,
  id: string,
  invoice: {
    kind: InvoiceKind;
    number: string;
    party: string;
    day: string;
    note: string | null;
    movesStock: boolean;
    lines: {
      productId: string;
      quantity: number;
      unitPrice: number;
      vatRate: number;
    }[];
  },
) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<{ replayed: boolean }>(
      "select public.save_invoice($1, $2, $3, $4, $5, $6, $7, $8) as replayed",
      [
        id,
        invoice.kind,
        invoice.number,
        invoice.party,
        invoice.day,
        invoice.note,
        invoice.movesStock,
        JSON.stringify(invoice.lines),
      ],
    );
    return rows[0].replayed;
  });
}

/** Returns false when the invoice does not exist. */
export function cancelInvoice(token: string, id: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<{ found: boolean }>(
      "select public.cancel_invoice($1) as found",
      [id],
    );
    return rows[0].found;
  });
}
