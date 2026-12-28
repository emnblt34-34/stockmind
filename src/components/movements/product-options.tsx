"use client";

import { memo } from "react";
import type { MovementProduct } from "@/lib/movements/data";

/**
 * Drawn from one list in the browser. As server output, thousands of options
 * would be sent again for every select; memo skips them while a form is typed.
 */
export const ProductOptions = memo(function ProductOptions({
  products,
  archived,
}: {
  products: MovementProduct[];
  archived: boolean;
}) {
  return products
    .filter((product) => product.archived === archived)
    .map(({ id, name, sku }) => (
      <option key={id} value={id}>
        {`${name} (${sku})`}
      </option>
    ));
});
