/** What the list and the report call the stock of a product. */
export function productStatus(product: {
  archived: boolean;
  currentStock: number;
  minimumStock: number;
}) {
  if (product.archived)
    return { tone: "neutral", label: "Arşivlendi" } as const;
  if (product.currentStock <= product.minimumStock)
    return { tone: "warning", label: "Kritik stok" } as const;
  return { tone: "success", label: "Yeterli stok" } as const;
}
