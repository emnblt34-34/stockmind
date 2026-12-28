import Link from "next/link";
import type { TopProduct } from "@/lib/dashboard/data";
import { listHref } from "@/lib/lists/params";
import { adet } from "@/lib/movements/input";

export function TopProducts({
  products,
  count,
  firstDay,
  lastDay,
}: {
  products: TopProduct[];
  /** All products with an issue in the period. */
  count: number;
  firstDay: string;
  lastDay: string;
}) {
  if (products.length === 0)
    return (
      <p className="chart-body muted">
        Bu dönemde stok çıkışı yok. Çıkış kaydettiğinizde ürünler burada
        sıralanır.
      </p>
    );
  return (
    <>
      <ol className="top-products">
        {products.map((product) => (
          <li key={product.id}>
            <div className="top-product">
              <Link
                href={listHref(
                  "/hareketler",
                  {
                    gecmisUrun: product.id,
                    tur: "out",
                    ilk: firstDay,
                    son: lastDay,
                  },
                  "#hareket-gecmisi",
                )}
                prefetch={false}
                className="text-link top-name"
              >
                {product.name}
              </Link>
              <strong className="whitespace-nowrap">
                {adet(product.quantity)}
              </strong>
            </div>
            <p className="muted wrap-anywhere">
              <span className="sku">{product.sku}</span>
              {product.archived && " · Arşivde"}
            </p>
            <div className="top-track" aria-hidden="true">
              <span
                className="chart-out"
                style={{
                  width: `${(product.quantity / products[0].quantity) * 100}%`,
                }}
              />
            </div>
          </li>
        ))}
      </ol>
      {count > products.length && (
        <p className="top-note muted">
          Çıkışı olan {count.toLocaleString("tr-TR")} üründen ilk{" "}
          {products.length} gösteriliyor.
        </p>
      )}
    </>
  );
}
