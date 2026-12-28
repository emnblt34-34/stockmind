export const INTEGER_MAX = 2_147_483_647;

type NumberResult =
  | { ok: true; value: number }
  | { ok: false; message: string };

/** `minimum` 1 is for movement quantities, 0 for thresholds and days. */
export function parseWholeNumber(
  input: unknown,
  minimum: 0 | 1 = 0,
): NumberResult {
  const allowed =
    minimum === 0
      ? "0 veya pozitif tam sayı"
      : "1 veya daha büyük bir tam sayı";
  const text = typeof input === "string" ? input.trim() : "";
  if (!text)
    return {
      ok: false,
      message:
        minimum === 0
          ? "Bir sayı yazın; gerekmiyorsa 0 girin."
          : "Miktarı yazın.",
    };
  if (/^-\d/.test(text))
    return {
      ok: false,
      message: `Negatif değer girilemez. ${allowed} yazın.`,
    };
  // "1.000" is a thousand in Turkish and one in English, so neither is guessed.
  if (!/^\d+$/.test(text))
    return {
      ok: false,
      message: `${allowed} yazın. Nokta, virgül ve birim kullanmayın.`,
    };
  const value = Number(text);
  if (value < minimum)
    return { ok: false, message: "Miktar en az 1 adet olmalı." };
  if (value > INTEGER_MAX)
    return {
      ok: false,
      message: `En fazla ${INTEGER_MAX.toLocaleString("tr-TR")} girilebilir.`,
    };
  return { ok: true, value };
}
