import { normalizeName } from "../validation/name";

export const PRODUCT_NAME_MAX = 200;
export const SKU_MAX = 64;
const INTEGER_MAX = 2_147_483_647;

export const productFields = [
  "name",
  "sku",
  "categoryId",
  "minimumStock",
  "leadTimeDays",
  "safetyDays",
] as const;
export type ProductField = (typeof productFields)[number];
export type ProductErrors = Partial<Record<ProductField, string>>;
export type ProductInput = {
  name: string;
  sku: string;
  categoryId: string;
  minimumStock: number;
  leadTimeDays: number;
  safetyDays: number;
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => UUID.test(value);

type Result<T> = { ok: true; value: T } | { ok: false; message: string };

export function normalizeSku(input: unknown): Result<string> {
  const text = typeof input === "string" ? input.trim() : "";
  if (!text) return { ok: false, message: "Ürün kodunu (SKU) yazın." };
  // Only a-z changes. toUpperCase() would also turn "ı" into "I" and "ß" into
  // "SS", silently saving a different code from the one that was typed.
  const sku = text.replace(/[a-z]/g, (letter) => letter.toUpperCase());
  if (sku.length > SKU_MAX)
    return { ok: false, message: `SKU en fazla ${SKU_MAX} karakter olabilir.` };
  if (!/^[A-Z0-9][A-Z0-9._-]*$/.test(sku))
    return {
      ok: false,
      message:
        "SKU harf veya rakamla başlamalı; yalnız A-Z, 0-9, nokta, tire ve alt çizgi içerebilir. Boşluk ve Türkçe harf kullanmayın.",
    };
  return { ok: true, value: sku };
}

export function parseWholeNumber(input: unknown): Result<number> {
  const text = typeof input === "string" ? input.trim() : "";
  if (!text)
    return { ok: false, message: "Bir sayı yazın; gerekmiyorsa 0 girin." };
  if (/^-\d/.test(text))
    return {
      ok: false,
      message: "Negatif değer girilemez. 0 veya pozitif tam sayı yazın.",
    };
  // "1.000" is a thousand in Turkish and one in English, so neither is guessed.
  if (!/^\d+$/.test(text))
    return {
      ok: false,
      message:
        "0 veya pozitif tam sayı yazın. Nokta, virgül ve birim kullanmayın.",
    };
  const value = Number(text);
  if (value > INTEGER_MAX)
    return {
      ok: false,
      message: `En fazla ${INTEGER_MAX.toLocaleString("tr-TR")} girilebilir.`,
    };
  return { ok: true, value };
}

export function parseProduct(
  raw: Record<ProductField, unknown>,
): { ok: true; product: ProductInput } | { ok: false; errors: ProductErrors } {
  const name = normalizeName(raw.name, "Ürün", PRODUCT_NAME_MAX);
  const sku = normalizeSku(raw.sku);
  const minimumStock = parseWholeNumber(raw.minimumStock);
  const leadTimeDays = parseWholeNumber(raw.leadTimeDays);
  const safetyDays = parseWholeNumber(raw.safetyDays);
  const categoryId = raw.categoryId;
  const categoryOk = typeof categoryId === "string" && isUuid(categoryId);

  if (
    name.ok &&
    sku.ok &&
    categoryOk &&
    minimumStock.ok &&
    leadTimeDays.ok &&
    safetyDays.ok
  )
    return {
      ok: true,
      product: {
        name: name.name,
        sku: sku.value,
        categoryId,
        minimumStock: minimumStock.value,
        leadTimeDays: leadTimeDays.value,
        safetyDays: safetyDays.value,
      },
    };

  const errors: ProductErrors = {};
  if (!name.ok) errors.name = name.message;
  if (!sku.ok) errors.sku = sku.message;
  if (!categoryOk) errors.categoryId = "Bir kategori seçin.";
  if (!minimumStock.ok) errors.minimumStock = minimumStock.message;
  if (!leadTimeDays.ok) errors.leadTimeDays = leadTimeDays.message;
  if (!safetyDays.ok) errors.safetyDays = safetyDays.message;
  return { ok: false, errors };
}
