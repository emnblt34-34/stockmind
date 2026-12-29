import { parsePrice } from "../validation/money";
import { parseWholeNumber } from "../validation/whole-number";

export type InvoiceKind = "purchase" | "sale";
export const invoiceKinds: Record<InvoiceKind, string> = {
  purchase: "Alış faturası",
  sale: "Satış faturası",
};
export const isInvoiceKind = (value: unknown): value is InvoiceKind =>
  value === "purchase" || value === "sale";

export const VAT_RATES = [0, 1, 10, 20] as const;
export const NUMBER_MAX = 40;
export const PARTY_MAX = 150;
/** One trillion lira in kuruş; every sum up to it is exact in JavaScript. */
export const LINE_MAX = 100_000_000_000_000;

/** Kuruş. VAT is rounded once per line, as on a printed invoice. */
export function lineTotal(quantity: number, unitPrice: number, rate: number) {
  const net = quantity * unitPrice;
  return { net, vat: Math.round((net * rate) / 100) };
}

export function invoiceTotal(
  lines: { quantity: number; unitPrice: number; vatRate: number }[],
) {
  let net = 0;
  let vat = 0;
  for (const line of lines) {
    const part = lineTotal(line.quantity, line.unitPrice, line.vatRate);
    net += part.net;
    vat += part.vat;
  }
  return { net, vat, gross: net + vat };
}

/** One line as typed; a text explains what is wrong with it. */
export function parseInvoiceLine(item: {
  quantity?: unknown;
  unitPrice?: unknown;
  vatRate?: unknown;
}) {
  const quantity = parseWholeNumber(item.quantity, 1);
  if (!quantity.ok) return quantity.message;
  const price = parsePrice(item.unitPrice);
  if (!price.ok) return price.message;
  if (price.value === null) return "Birim fiyatı yazın.";
  const vatRate = VAT_RATES.find((rate) => String(rate) === item.vatRate);
  if (vatRate === undefined) return "KDV oranını listeden seçin.";
  if (quantity.value * price.value > LINE_MAX)
    return "Satır tutarı çok büyük. Adedi ve fiyatı kontrol edin.";
  return { quantity: quantity.value, unitPrice: price.value, vatRate };
}
