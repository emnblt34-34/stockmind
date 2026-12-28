import { Suspense } from "react";
import { FilterForm } from "@/components/lists/filter-form";
import { ListHeading } from "@/components/lists/list-heading";
import {
  ActiveFilters,
  InvalidFilter,
  ListLoading,
  NoResults,
} from "@/components/lists/list-states";
import { Pagination } from "@/components/lists/pagination";
import { ProductTable } from "@/components/products/product-table";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth/access";
import { listHref, parsePage, type RawParams } from "@/lib/lists/params";
import { type CategoryOption, listProducts } from "@/lib/products/data";
import {
  type ProductFilter,
  type ProductFilterKey,
  parseProductFilter,
} from "@/lib/products/filter";
import { PRODUCT_NAME_MAX } from "@/lib/products/input";

const PATH = "/urunler";
const HASH = "#urun-listesi";

export function ProductList({
  raw,
  categories,
}: {
  raw: RawParams;
  categories: CategoryOption[];
}) {
  const { filter, values, errors, active } = parseProductFilter(
    raw,
    categories,
  );
  const page = parsePage(raw);
  const list = JSON.stringify([values, page]);
  return (
    <Card>
      <div className="section-heading">
        <ListHeading id="urun-listesi" list={list}>
          Ürün listesi
        </ListHeading>
      </div>
      {categories.length > 0 && (
        <FilterForm
          label="Ürünleri filtrele"
          path={PATH}
          hash={HASH}
          values={values}
        >
          <Field id="filtre-ara" label="Ürün adı veya SKU" error={errors.ara}>
            {(control) => (
              <input
                {...control}
                type="search"
                name="ara"
                defaultValue={values.ara}
                maxLength={PRODUCT_NAME_MAX}
                autoComplete="off"
              />
            )}
          </Field>
          <Field id="filtre-kategori" label="Kategori" error={errors.kategori}>
            {(control) => (
              <select
                {...control}
                name="kategori"
                defaultValue={filter.categoryId ?? ""}
              >
                <option value="">Tüm kategoriler</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field id="filtre-stok" label="Stok durumu" error={errors.stok}>
            {(control) => (
              <select
                {...control}
                name="stok"
                defaultValue={filter.critical ? "kritik" : ""}
              >
                <option value="">Tüm durumlar</option>
                <option value="kritik">Kritik stok (minimum veya altı)</option>
              </select>
            )}
          </Field>
        </FilterForm>
      )}
      {Object.keys(errors).length > 0 ? (
        <InvalidFilter />
      ) : (
        <Suspense key={list} fallback={<ListLoading />}>
          <ProductResults
            filter={filter}
            values={values}
            active={active}
            page={page}
          />
        </Suspense>
      )}
    </Card>
  );
}

async function ProductResults({
  filter,
  values,
  active,
  page,
}: {
  filter: ProductFilter;
  values: Record<ProductFilterKey, string>;
  active: string[];
  page: number;
}) {
  const { token } = await requireAdmin();
  const result = await listProducts(token, filter, page);
  const total = result.active + result.archived;
  if (total === 0 && active.length === 0)
    return (
      <EmptyState
        title="Henüz ürün yok"
        description="İlk ürününüzü “Yeni ürün ekle” ile kaydedin."
      />
    );
  return (
    <>
      <div className="list-summary">
        <ActiveFilters active={active} />
        <p className="muted">
          {active.length > 0 && "Filtreye uyan: "}
          <span>
            {result.active.toLocaleString("tr-TR")} etkin ürün
            {result.archived > 0 &&
              ` · ${result.archived.toLocaleString("tr-TR")} arşivde`}
          </span>
        </p>
      </div>
      {total === 0 ? (
        <NoResults />
      ) : (
        <>
          <ProductTable products={result.products} />
          <Pagination
            label="Ürün sayfaları"
            unit="ürün"
            page={result.page}
            pages={result.pages}
            total={total}
            href={(sayfa) => listHref(PATH, { ...values, sayfa }, HASH)}
          />
        </>
      )}
    </>
  );
}
