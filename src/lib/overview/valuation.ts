export type ValuedProduct = {
  id: string;
  name: string;
  sku: string;
  category: string;
  stock: number;
  /** Kuruş. */
  purchasePrice: number | null;
  salePrice: number | null;
  /** Normal issues of the last 90 days. */
  issued: number;
  /** YYYY-MM-DD of the last normal issue. */
  lastIssue: string | null;
  /** Completed days since the tracking began. */
  trackedDays: number;
};
export type AbcClass = "A" | "B" | "C";

export const IDLE_DAYS = 30;
export const ABC_DAYS = 90;

/** What the stock cost; null when the price is not known. */
export const stockValue = (product: ValuedProduct) =>
  product.purchasePrice === null ? null : product.stock * product.purchasePrice;

/**
 * Products by the cost of what went out, the largest first. A product belongs
 * to the class in which its part of the total begins: A up to 80 %, B up to
 * 95 %, then C. Without a price or without an issue there is no class.
 */
export function classify(products: ValuedProduct[]) {
  const moved = products
    .flatMap((product) =>
      product.purchasePrice && product.issued > 0
        ? [{ product, value: product.issued * product.purchasePrice }]
        : [],
    )
    .sort((a, b) => b.value - a.value);
  const total = moved.reduce((sum, { value }) => sum + value, 0);
  let before = 0;
  return moved.map(({ product, value }) => {
    const share = before / total;
    before += value;
    const abc: AbcClass = share < 0.8 ? "A" : share < 0.95 ? "B" : "C";
    return { product, value, share: value / total, abc };
  });
}

/** Stock that nobody asked for in the last days, the most costly first. */
export const idleProducts = (products: ValuedProduct[], idleSince: string) =>
  products
    .filter(
      (product) =>
        product.stock > 0 &&
        product.trackedDays >= IDLE_DAYS &&
        (product.lastIssue === null || product.lastIssue < idleSince),
    )
    .sort((a, b) => (stockValue(b) ?? 0) - (stockValue(a) ?? 0));

export function summarize(products: ValuedProduct[]) {
  const categories = new Map<
    string,
    { name: string; products: number; stock: number; value: number }
  >();
  let cost = 0;
  let margin = 0;
  let unpriced = 0;
  for (const product of products) {
    const value = stockValue(product);
    const row = categories.get(product.category) ?? {
      name: product.category,
      products: 0,
      stock: 0,
      value: 0,
    };
    row.products += 1;
    row.stock += product.stock;
    row.value += value ?? 0;
    categories.set(product.category, row);
    cost += value ?? 0;
    if (value === null) unpriced += 1;
    else if (product.salePrice !== null)
      margin += product.stock * product.salePrice - value;
  }
  return {
    cost,
    margin,
    unpriced,
    categories: [...categories.values()].sort((a, b) => b.value - a.value),
  };
}
