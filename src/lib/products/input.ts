import { parsePrice, priceText } from "../validation/money";
import { normalizeName } from "../validation/name";
import { parseOptionalText } from "../validation/text";
import { parseWholeNumber } from "../validation/whole-number";

export const PRODUCT_NAME_MAX = 200;
export const SKU_MAX = 64;
export const BARCODE_MAX = 48;
export const SHELF_MAX = 40;

export const productFields = [
  "name",
  "sku",
  "categoryId",
  "minimumStock",
  "leadTimeDays",
  "safetyDays",
  // Optional from here on.
  "supplierId",
  "barcode",
  "shelf",
  "purchasePrice",
  "salePrice",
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
  supplierId: string | null;
  barcode: string | null;
  shelf: string | null;
  /** Kuruş. */
  purchasePrice: number | null;
  salePrice: number | null;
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

/** What a scanner types, without spaces and in upper case; empty means none. */
export function normalizeBarcode(input: unknown): Result<string | null> {
  const text = typeof input === "string" ? input.replace(/\s/g, "") : "";
  if (!text) return { ok: true, value: null };
  const barcode = text.replace(/[a-z]/g, (letter) => letter.toUpperCase());
  return /^[A-Z0-9-]{4,48}$/.test(barcode)
    ? { ok: true, value: barcode }
    : {
        ok: false,
        message: `Barkod 4-${BARCODE_MAX} karakter olmalı; yalnız rakam, İngilizce harf ve tire içerebilir.`,
      };
}

export function parseProduct(
  raw: Partial<Record<ProductField, unknown>>,
): { ok: true; product: ProductInput } | { ok: false; errors: ProductErrors } {
  const name = normalizeName(raw.name, "Ürün", PRODUCT_NAME_MAX);
  const sku = normalizeSku(raw.sku);
  const minimumStock = parseWholeNumber(raw.minimumStock);
  const leadTimeDays = parseWholeNumber(raw.leadTimeDays);
  const safetyDays = parseWholeNumber(raw.safetyDays);
  const categoryId = raw.categoryId;
  const categoryOk = typeof categoryId === "string" && isUuid(categoryId);
  const supplierId = raw.supplierId || null;
  const supplierOk =
    supplierId === null ||
    (typeof supplierId === "string" && isUuid(supplierId));
  const barcode = normalizeBarcode(raw.barcode);
  const shelf = parseOptionalText(raw.shelf, "Raf yeri", SHELF_MAX);
  const purchasePrice = parsePrice(raw.purchasePrice);
  const salePrice = parsePrice(raw.salePrice);

  if (
    name.ok &&
    sku.ok &&
    categoryOk &&
    minimumStock.ok &&
    leadTimeDays.ok &&
    safetyDays.ok &&
    supplierOk &&
    barcode.ok &&
    shelf.ok &&
    purchasePrice.ok &&
    salePrice.ok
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
        supplierId,
        barcode: barcode.value,
        shelf: shelf.value,
        purchasePrice: purchasePrice.value,
        salePrice: salePrice.value,
      },
    };

  const errors: ProductErrors = {};
  if (!name.ok) errors.name = name.message;
  if (!sku.ok) errors.sku = sku.message;
  if (!categoryOk) errors.categoryId = "Bir kategori seçin.";
  if (!minimumStock.ok) errors.minimumStock = minimumStock.message;
  if (!leadTimeDays.ok) errors.leadTimeDays = leadTimeDays.message;
  if (!safetyDays.ok) errors.safetyDays = safetyDays.message;
  if (!supplierOk) errors.supplierId = "Listeden bir tedarikçi seçin.";
  if (!barcode.ok) errors.barcode = barcode.message;
  if (!shelf.ok) errors.shelf = shelf.message;
  if (!purchasePrice.ok) errors.purchasePrice = purchasePrice.message;
  if (!salePrice.ok) errors.salePrice = salePrice.message;
  return { ok: false, errors };
}

/** The stored product as the texts of its form. */
export const productTexts = (
  product: ProductInput,
): Record<ProductField, string> => ({
  name: product.name,
  sku: product.sku,
  categoryId: product.categoryId,
  minimumStock: String(product.minimumStock),
  leadTimeDays: String(product.leadTimeDays),
  safetyDays: String(product.safetyDays),
  supplierId: product.supplierId ?? "",
  barcode: product.barcode ?? "",
  shelf: product.shelf ?? "",
  purchasePrice: priceText(product.purchasePrice),
  salePrice: priceText(product.salePrice),
});
