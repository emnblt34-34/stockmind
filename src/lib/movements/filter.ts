import {
  formatDay,
  isDay,
  type ParsedFilter,
  type RawParams,
  readParam,
} from "../lists/params";
import { isMovementType, type MovementType, movementTypes } from "./input";

/**
 * Both days are included. The query turns them into one half-open range in
 * Türkiye time: from `firstDay` 00:00 up to, not including, 00:00 after `lastDay`.
 */
export type MovementFilter = {
  productId: string | null;
  type: MovementType | null;
  firstDay: string | null;
  lastDay: string | null;
};
// "urun" already means the product selected in the movement form.
export type MovementFilterKey = "gecmisUrun" | "tur" | "ilk" | "son";

export function parseMovementFilter(
  raw: RawParams,
  products: { id: string; name: string; sku: string }[],
): ParsedFilter<MovementFilter, MovementFilterKey> {
  const values = {
    gecmisUrun: readParam(raw, "gecmisUrun"),
    tur: readParam(raw, "tur"),
    ilk: readParam(raw, "ilk"),
    son: readParam(raw, "son"),
  };
  const { ilk, son, tur } = values;
  const errors: Partial<Record<MovementFilterKey, string>> = {};
  const active: string[] = [];

  const product = products.find((item) => item.id === values.gecmisUrun);
  if (product) active.push(`Ürün: ${product.name} (${product.sku})`);
  else if (values.gecmisUrun)
    errors.gecmisUrun = "Bu ürün bulunamadı. Listeden bir ürün seçin.";

  const type = isMovementType(tur) ? tur : null;
  if (type) active.push(`Tür: ${movementTypes[type]}`);
  else if (tur) errors.tur = "Listeden bir hareket türü seçin.";

  for (const key of ["ilk", "son"] as const)
    if (values[key] && !isDay(values[key]))
      errors[key] = "Geçerli bir tarih seçin.";
  // Days in this form sort like dates. A reversed range is not swapped silently.
  if (!errors.ilk && !errors.son) {
    if (ilk && son && son < ilk)
      errors.son = "Son gün, ilk günden önce olamaz.";
    else if (ilk && ilk === son) active.push(`Tarih: ${formatDay(ilk)}`);
    else if (ilk && son)
      active.push(`Tarih: ${formatDay(ilk)} – ${formatDay(son)}`);
    else if (ilk) active.push(`Tarih: ${formatDay(ilk)} ve sonrası`);
    else if (son) active.push(`Tarih: ${formatDay(son)} ve öncesi`);
  }

  return {
    filter: {
      productId: product?.id ?? null,
      type,
      firstDay: ilk || null,
      lastDay: son || null,
    },
    values,
    errors,
    active,
  };
}
