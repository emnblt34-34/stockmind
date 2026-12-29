import { randomUUID } from "node:crypto";
import { adet, UNKNOWN_RESULT } from "../movements/input";
import type { BatchState } from "./input";

const texts: Record<string, string> = {
  stock_movements_product_id_fkey: "Bu ürün bulunamadı.",
  purchase_order_lines_product_id_fkey: "Bu ürün bulunamadı.",
  stock_movements_product_active:
    "Bu ürün arşivlenmiş; yeni hareket eklenemez. Önce arşivden çıkarın.",
  products_stock_valid: "Bu girişle stok üst sınırı aşıyor.",
  purchase_order_lines_received_valid:
    "Siparişte kalan miktardan fazla. Fazla geleni “Hızlı işlem”den ayrıca girin.",
};
const orders: Record<string, string> = {
  purchase_orders_ordered_only:
    "Bu sipariş artık teslim alınamaz; tamamlanmış veya iptal edilmiş.",
  purchase_order_lines_order_id_fkey: "Sipariş bulunamadı.",
  purchase_orders_supplier_id_fkey:
    "Seçilen tedarikçi silinmiş. Başka bir tedarikçi seçin.",
  purchase_orders_draft_only:
    "Bu sipariş artık taslak değil, bu yüzden değiştirilemez. Sayfayı yenileyin.",
  invoices_purchase_number_key:
    "Bu firmanın aynı numaralı faturası zaten kayıtlı. Faturalar listesinden kontrol edin.",
  invoices_sale_number_key:
    "Bu numarayla kayıtlı bir satış faturası zaten var. Başka bir numara yazın.",
  purchase_orders_revision_current:
    "Kaydedilmedi. Bu taslak siz açtıktan sonra başka bir sekmede veya cihazda değişti. Sayfayı yenileyip güncel hâlini düzenleyin.",
  purchase_orders_transition_valid:
    "Sipariş bu duruma geçirilemez. Sayfayı yenileyip güncel durumuna bakın.",
};

/**
 * Turns a database refusal into words. `settled` is false while nothing is
 * known: then the same request id is kept, so a repeat cannot count twice.
 */
export function describeRefusal(error: unknown): {
  settled: boolean;
  message: string;
  lineErrors: Record<string, string>;
} {
  const { constraint = "", detail } = error as {
    constraint?: string;
    detail?: string;
  };
  let line: { productId?: string; stock?: number | null } = {};
  try {
    line = JSON.parse(detail ?? "{}");
  } catch {
    // Details of other errors are plain text and are not shown.
  }
  const refuse = (message: string, text?: string) => ({
    settled: true,
    message,
    lineErrors: line.productId && text ? { [line.productId]: text } : {},
  });
  if (constraint === "stock_batches_request_key")
    return refuse(
      "Bu işlem kaydedilmedi. Önceki gönderiminiz farklı bilgilerle zaten kaydedilmiş. Hareket geçmişini kontrol edin; bunu ayrı bir işlem olarak eklemek istiyorsanız yeniden kaydedin.",
    );
  if (constraint === "stock_movements_stock_sufficient")
    return refuse(
      "Yetersiz stok. Hiçbir ürün kaydedilmedi; işaretli satırı düzeltin.",
      `Mevcut stok ${adet(line.stock ?? 0)}; daha fazlası çıkarılamaz.`,
    );
  if (constraint === "stock_count_unchanged")
    return refuse(
      "Sayım kaydedilmedi. Siz sayarken bir ürünün stoğu değişti.",
      `Stok artık ${adet(line.stock ?? 0)}. Ürünü yeniden sayıp yazın.`,
    );
  if (Object.hasOwn(texts, constraint))
    return refuse(
      "Hiçbir ürün kaydedilmedi. İşaretli satırı düzeltin.",
      texts[constraint],
    );
  if (Object.hasOwn(orders, constraint)) return refuse(orders[constraint]);
  return { settled: false, message: UNKNOWN_RESULT, lineErrors: {} };
}

export const isOutdatedDraft = (error: unknown) =>
  (error as { constraint?: string }).constraint ===
  "purchase_orders_revision_current";

export function refusedState(error: unknown, requestId: string): BatchState {
  const { settled, message, lineErrors } = describeRefusal(error);
  return {
    ok: false,
    message,
    lineErrors,
    requestId: settled ? randomUUID() : requestId,
  };
}
