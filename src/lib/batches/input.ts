import { parseInvoiceLine } from "../invoices/view";
import { isUuid } from "../products/input";
import { parsePrice } from "../validation/money";
import { INTEGER_MAX, parseWholeNumber } from "../validation/whole-number";

export const MAX_LINES = 200;

/** Answer of every form that sends several products at once. */
export type BatchState = {
  ok: boolean;
  message: string;
  /** By product id, shown beside its row. */
  lineErrors: Record<string, string>;
  /** Id of the next submission. It changes only once the last one is settled. */
  requestId: string;
};

type Lines<Line> =
  | { ok: true; lines: Line[] }
  | { ok: false; message: string; lineErrors: Record<string, string> };

/**
 * These arrive from the browser as data, not as form fields, so nothing about
 * their shape is trusted.
 */
function readLines<Line>(
  input: unknown,
  read: (item: Record<string, unknown>) => Line | string,
): Lines<Line & { productId: string }> {
  const lineErrors: Record<string, string> = {};
  const lines: (Line & { productId: string })[] = [];
  if (!Array.isArray(input) || input.length === 0)
    return { ok: false, message: "En az bir ürün ekleyin.", lineErrors };
  if (input.length > MAX_LINES)
    return {
      ok: false,
      message: `Bir işlemde en fazla ${MAX_LINES} ürün olabilir. İşlemi bölün.`,
      lineErrors,
    };
  const seen = new Set<string>();
  for (const item of input) {
    const id = (item as { productId?: unknown } | null)?.productId;
    if (typeof id !== "string" || !isUuid(id) || seen.has(id.toLowerCase()))
      return {
        ok: false,
        message: "Ürün listesi geçersiz. Sayfayı yenileyip yeniden deneyin.",
        lineErrors: {},
      };
    seen.add(id.toLowerCase());
    const line = read(item as Record<string, unknown>);
    if (typeof line === "string") lineErrors[id] = line;
    else lines.push({ ...line, productId: id });
  }
  return Object.keys(lineErrors).length > 0
    ? { ok: false, message: "İşaretli satırları düzeltin.", lineErrors }
    : { ok: true, lines };
}

export const parseQuantityLines = (input: unknown) =>
  readLines(input, (item) => {
    const quantity = parseWholeNumber(item.quantity, 1);
    return quantity.ok ? { quantity: quantity.value } : quantity.message;
  });

export const parseOrderLines = (input: unknown) =>
  readLines(input, (item) => {
    const quantity = parseWholeNumber(item.quantity, 1);
    if (!quantity.ok) return quantity.message;
    const price = parsePrice(item.unitPrice);
    if (!price.ok) return price.message;
    return { quantity: quantity.value, unitPrice: price.value };
  });

export const parseInvoiceLines = (input: unknown) =>
  readLines(input, parseInvoiceLine);

export const parseCountLines = (input: unknown) =>
  readLines(input, (item) => {
    const { expected } = item;
    if (
      typeof expected !== "number" ||
      !Number.isInteger(expected) ||
      expected < 0 ||
      expected > INTEGER_MAX
    )
      return "Kayıtlı stok okunamadı. Sayfayı yenileyin.";
    const counted = parseWholeNumber(item.counted);
    return counted.ok ? { expected, counted: counted.value } : counted.message;
  });
