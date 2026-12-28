import { formatDay } from "../lists/params";
import { adet } from "../movements/input";
import {
  type AnalyzedProduct,
  addDays,
  firstFullDay,
  orderOf,
  WINDOW_DAYS,
} from "./suggestion";

const decimal = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
const average = new Intl.NumberFormat("tr-TR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});
/** Marks a value that lost digits, so the shown sums do not look wrong. */
const about = (value: number, text: string) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-6 ? text : `≈${text}`;

/** One issue in 30 days is 0,03, so an average never looks like zero. */
export const formatAverage = (value: number) => average.format(value);

/**
 * An average of 30 days says nothing exact about a day years from now, and
 * "0 gün" would hide that something is left.
 */
export function formatDaysLeft(days: number, stock: number) {
  if (days > 365) return "1 yıldan uzun";
  if (days === 0 && stock > 0) return "1 günden az";
  return `${days} gün`;
}

/** The most urgent thing to say about the stock, for the page and the report. */
export function stockStatus(product: AnalyzedProduct) {
  if (product.stock === 0)
    return { tone: "danger", label: "Stok bitti" } as const;
  if (product.critical)
    return { tone: "warning", label: "Kritik stok" } as const;
  if (orderOf(product) > 0)
    return { tone: "info", label: "Sipariş önerilir" } as const;
  // Without any target days nothing was compared, so nothing is "enough".
  if (
    product.suggestion.status === "hesaplandi" &&
    product.suggestion.targetDays > 0
  )
    return { tone: "success", label: "Yeterli stok" } as const;
  return { tone: "neutral", label: "Minimumun üstünde" } as const;
}

/** Why the figures of one product are what they are, in short sentences. */
export function explain(product: AnalyzedProduct): string[] {
  const { stock, issued, minimumStock, suggestion } = product;
  const reasons: string[] = [];
  if (product.critical)
    reasons.push(
      stock === minimumStock
        ? `Stok, minimuma (${adet(minimumStock)}) eşit.`
        : `Stok, minimumun (${adet(minimumStock)}) altında.`,
    );

  if (suggestion.status === "veri-yok") {
    const first = firstFullDay(product.trackingStart);
    reasons.push(
      `Ürün ${formatDay(product.trackingStart.slice(0, 10))} tarihinden beri izleniyor: ${WINDOW_DAYS} tamamlanmış günün ${product.trackedDays} günü doldu.`,
      `Hesap en erken ${formatDay(addDays(first, WINDOW_DAYS))} tarihinde yapılabilir.`,
    );
    return reasons;
  }
  if (suggestion.status === "cikis-yok") {
    reasons.push(
      `Son ${WINDOW_DAYS} tamamlanmış günde stok çıkışı yok; yeterlilik ve sipariş miktarı hesaplanmaz.`,
    );
    return reasons;
  }

  const { daysLeft, targetDays, needed, order } = suggestion;
  const daily = about(suggestion.average, formatAverage(suggestion.average));
  reasons.push(
    `${adet(issued)} çıkış ÷ ${WINDOW_DAYS} gün = günde ${daily} adet.`,
    stock === 0
      ? "Elde stok yok."
      : `${adet(stock)} stok ÷ ${daily} → yeterlilik ${formatDaysLeft(daysLeft, stock)}.`,
  );
  if (targetDays === 0) {
    reasons.push(
      "Tedarik ve güvenlik günleri 0 olduğu için sipariş miktarı 0 çıkar. Ürünü düzenleyip günleri girin.",
    );
    return reasons;
  }
  const need = about(needed, decimal.format(needed));
  const target = `${daily} × (${product.leadTimeDays.toLocaleString("tr-TR")} tedarik + ${product.safetyDays.toLocaleString("tr-TR")} güvenlik) gün = ${need} adet gerekir`;
  if (order === 0) reasons.push(`${target}; eldeki stok bunu karşılıyor.`);
  else
    reasons.push(
      `${target}; ${need} − ${stock.toLocaleString("tr-TR")} ${Number.isInteger(needed) ? "=" : "yukarı yuvarlanınca"} ${adet(order)} önerilir.`,
    );
  return reasons;
}
