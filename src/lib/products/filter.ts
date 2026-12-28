import { type ParsedFilter, type RawParams, readParam } from "../lists/params";
import { cleanText, hasHiddenCharacter } from "../validation/name";
import { PRODUCT_NAME_MAX } from "./input";

export type ProductFilter = {
  search: string | null;
  categoryId: string | null;
  critical: boolean;
};
export type ProductFilterKey = "ara" | "kategori" | "stok";

export function parseProductFilter(
  raw: RawParams,
  categories: { id: string; name: string }[],
): ParsedFilter<ProductFilter, ProductFilterKey> {
  const values = {
    ara: cleanText(readParam(raw, "ara")),
    kategori: readParam(raw, "kategori"),
    stok: readParam(raw, "stok"),
  };
  const errors: Partial<Record<ProductFilterKey, string>> = {};
  const active: string[] = [];

  // PostgreSQL cannot store a NUL character, so it must not reach the query.
  if (hasHiddenCharacter(values.ara))
    errors.ara = "Aramada görünmeyen veya geçersiz karakter var.";
  else if ([...values.ara].length > PRODUCT_NAME_MAX)
    errors.ara = `En fazla ${PRODUCT_NAME_MAX} karakter arayabilirsiniz.`;
  else if (values.ara) active.push(`Arama: “${values.ara}”`);

  const category = categories.find((item) => item.id === values.kategori);
  if (category) active.push(`Kategori: ${category.name}`);
  else if (values.kategori)
    errors.kategori = "Bu kategori bulunamadı. Listeden bir kategori seçin.";

  if (values.stok === "kritik") active.push("Stok durumu: Kritik stok");
  else if (values.stok) errors.stok = "Listeden bir stok durumu seçin.";

  return {
    filter: {
      search: values.ara || null,
      categoryId: category?.id ?? null,
      critical: values.stok === "kritik",
    },
    values,
    errors,
    active,
  };
}
