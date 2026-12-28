import { isUuid } from "../products/input";
import { cleanText, hasHiddenCharacter } from "../validation/name";
import { parseWholeNumber } from "../validation/whole-number";

export const REASON_MAX = 1000;

/** Shown when neither success nor refusal is known. */
export const UNKNOWN_RESULT =
  "İşlemin sonucu doğrulanamadı. Bilgileri değiştirmeden yeniden kaydedin; hareket zaten kaydedildiyse ikinci kez eklenmez.";

/** The database function refuses every other type too. */
export const movementTypes = {
  in: "Stok girişi",
  out: "Stok çıkışı",
  adjustment_in: "Düzeltme girişi",
  adjustment_out: "Düzeltme çıkışı",
  opening: "Açılış stoğu",
};
export type MovementType = keyof typeof movementTypes;

/** Quantities are always positive; only the type decides the direction. */
export const movementSigns: Record<MovementType, 1 | -1> = {
  in: 1,
  out: -1,
  adjustment_in: 1,
  adjustment_out: -1,
  opening: 1,
};

/** Corrections of a count. They need a reason and are not consumption. */
export const isAdjustment = (type: unknown) =>
  type === "adjustment_in" || type === "adjustment_out";

export const adet = (value: number) => `${value.toLocaleString("tr-TR")} adet`;

/** "+20 adet" or "−7 adet": the sign is text, so colour is never needed. */
export const signedAdet = (type: MovementType, quantity: number) =>
  `${movementSigns[type] > 0 ? "+" : "−"}${adet(quantity)}`;

export const movementFields = [
  "productId",
  "type",
  "quantity",
  "reason",
] as const;
export type MovementField = (typeof movementFields)[number];
export type MovementErrors = Partial<Record<MovementField, string>>;
export type MovementInput = {
  productId: string;
  type: MovementType;
  quantity: number;
  reason: string | null;
};

export const isMovementType = (value: unknown): value is MovementType =>
  typeof value === "string" && Object.hasOwn(movementTypes, value);

export function parseMovement(
  raw: Record<MovementField, unknown>,
):
  | { ok: true; movement: MovementInput }
  | { ok: false; errors: MovementErrors } {
  const { productId, type } = raw;
  const productOk = typeof productId === "string" && isUuid(productId);
  const typeOk = isMovementType(type);
  const quantity = parseWholeNumber(raw.quantity, 1);
  const reason = typeof raw.reason === "string" ? cleanText(raw.reason) : "";
  const reasonError = hasHiddenCharacter(reason)
    ? "Açıklamada görünmeyen veya geçersiz karakter var."
    : // PostgreSQL counts code points, not UTF-16 units.
      [...reason].length > REASON_MAX
      ? `Açıklama en fazla ${REASON_MAX} karakter olabilir.`
      : !reason && isAdjustment(type)
        ? "Düzeltmenin gerekçesini yazın."
        : undefined;

  if (productOk && typeOk && quantity.ok && !reasonError)
    return {
      ok: true,
      movement: {
        productId,
        type,
        quantity: quantity.value,
        reason: reason || null,
      },
    };

  const errors: MovementErrors = {};
  if (!productOk) errors.productId = "Bir ürün seçin.";
  if (!typeOk) errors.type = "Hareket türünü seçin.";
  if (!quantity.ok) errors.quantity = quantity.message;
  if (reasonError) errors.reason = reasonError;
  return { ok: false, errors };
}
