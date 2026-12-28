import "server-only";
import { readAnalysis } from "@/lib/analysis/data";
import { orderOf, selectAnalysis } from "@/lib/analysis/suggestion";
import { readOnOrder } from "./data";
import { netOrder } from "./view";

/**
 * Products to order: the suggestion of the analysis without what is on its
 * way. Critical stock without a suggestion comes with 0, so that no quantity
 * is invented; if something is on its way already, it is left out.
 */
export async function readNeeds(token: string) {
  const [{ products }, onOrder] = await Promise.all([
    readAnalysis(token, null, null),
    readOnOrder(token),
  ]);
  return selectAnalysis(products, null).flatMap((product) => {
    const coming = onOrder.get(product.id) ?? 0;
    const quantity = netOrder(orderOf(product), coming);
    return quantity > 0 || (product.critical && coming === 0)
      ? [{ id: product.id, quantity }]
      : [];
  });
}
