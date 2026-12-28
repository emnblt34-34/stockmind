import { Field } from "@/components/ui/field";
import type { CategoryOption } from "@/lib/products/data";
import { PRODUCT_NAME_MAX } from "@/lib/products/input";

/** The filters that the product list and the analysis have in common. */
export function ProductSearchFields({
  search,
  categoryId,
  errors,
  categories,
}: {
  search: string;
  categoryId: string | null;
  errors: { ara?: string; kategori?: string };
  categories: CategoryOption[];
}) {
  return (
    <>
      <Field id="filtre-ara" label="Ürün adı veya SKU" error={errors.ara}>
        {(control) => (
          <input
            {...control}
            type="search"
            name="ara"
            defaultValue={search}
            maxLength={PRODUCT_NAME_MAX}
            autoComplete="off"
          />
        )}
      </Field>
      <Field id="filtre-kategori" label="Kategori" error={errors.kategori}>
        {(control) => (
          <select {...control} name="kategori" defaultValue={categoryId ?? ""}>
            <option value="">Tüm kategoriler</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        )}
      </Field>
    </>
  );
}
