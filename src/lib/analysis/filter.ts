import { type ParsedFilter, type RawParams, readParam } from "../lists/params";
import { type ProductFilterKey, parseProductFilter } from "../products/filter";
import { type Outcome, outcomes } from "./suggestion";

export type AnalysisFilter = {
  search: string | null;
  categoryId: string | null;
  outcome: Outcome | null;
};
export type AnalysisFilterKey = Exclude<ProductFilterKey, "stok"> | "sonuc";

/** Name, SKU and category work as in the product list. */
export function parseAnalysisFilter(
  raw: RawParams,
  categories: { id: string; name: string }[],
): ParsedFilter<AnalysisFilter, AnalysisFilterKey> {
  const { ara, kategori } = raw;
  const products = parseProductFilter({ ara, kategori }, categories);
  const { search, categoryId } = products.filter;
  const sonuc = readParam(raw, "sonuc");
  const outcome = Object.hasOwn(outcomes, sonuc) ? (sonuc as Outcome) : null;
  return {
    filter: { search, categoryId, outcome },
    values: {
      ara: products.values.ara,
      kategori: products.values.kategori,
      sonuc,
    },
    errors:
      sonuc && !outcome
        ? { ...products.errors, sonuc: "Listeden bir analiz sonucu seçin." }
        : products.errors,
    active: outcome
      ? [...products.active, `Analiz sonucu: ${outcomes[outcome]}`]
      : products.active,
  };
}
