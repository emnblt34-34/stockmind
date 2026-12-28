import { INTEGER_MAX } from "./whole-number";

type PriceResult =
  | { ok: true; value: number | null }
  | { ok: false; message: string };

/**
 * "149,90" becomes 14990 kuruş, without a floating-point step in between.
 * "1.000" is a thousand in Turkish and one in English, so a dot is refused.
 */
export function parsePrice(input: unknown): PriceResult {
  const text = typeof input === "string" ? input.trim() : "";
  if (!text) return { ok: true, value: null };
  const match = /^(\d{1,10})(?:,(\d{1,2}))?$/.exec(text);
  if (!match)
    return {
      ok: false,
      message:
        "Fiyatı 149,90 biçiminde yazın. Kuruş için virgül kullanın; nokta ve ₺ yazmayın.",
    };
  const value =
    Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return value > INTEGER_MAX
    ? {
        ok: false,
        message: `En fazla ${formatMoney(INTEGER_MAX)} girilebilir.`,
      }
    : { ok: true, value };
}

const money = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
});
/** Kuruş as "₺149,90". */
export const formatMoney = (kurus: number) => money.format(kurus / 100);

/** Kuruş as it is typed in a form. */
export const priceText = (kurus: number | null) =>
  kurus === null
    ? ""
    : `${Math.floor(kurus / 100)},${String(kurus % 100).padStart(2, "0")}`;
