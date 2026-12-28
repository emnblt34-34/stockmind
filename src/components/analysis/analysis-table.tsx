import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { type AnalyzedProduct, orderOf } from "@/lib/analysis/suggestion";
import {
  explain,
  formatAverage,
  formatDaysLeft,
  stockStatus,
} from "@/lib/analysis/view";
import { listHref } from "@/lib/lists/params";
import { adet } from "@/lib/movements/input";

/** Figures that were not calculated are never shown as a number. */
function figures({ suggestion, stock }: AnalyzedProduct) {
  if (suggestion.status === "veri-yok") return ["Yeterli veri yok", "—", "—"];
  if (suggestion.status === "cikis-yok")
    return ["Bu dönemde çıkış yok", "—", "—"];
  const { average, daysLeft, order } = suggestion;
  return [
    `${formatAverage(average)} adet/gün`,
    formatDaysLeft(daysLeft, stock),
    adet(order),
  ];
}

// Each product has its own row group: the figures, then the reasons below them.
// Below 768 px the group becomes a card; data-label supplies the column name.
export function AnalysisTable({
  products,
  firstDay,
  lastDay,
}: {
  products: AnalyzedProduct[];
  firstDay: string;
  lastDay: string;
}) {
  return (
    <table
      className="data-table analysis-table"
      aria-labelledby="stok-onerileri"
    >
      <thead>
        <tr>
          <th scope="col">Ürün</th>
          <th scope="col">Durum</th>
          <th scope="col" className="number">
            Mevcut stok
          </th>
          <th scope="col" className="number">
            Günlük ortalama
          </th>
          <th scope="col" className="number">
            Yaklaşık yeterlilik
          </th>
          <th scope="col" className="number">
            Önerilen sipariş
          </th>
        </tr>
      </thead>
      {products.map((product) => {
        const [average, daysLeft, order] = figures(product);
        const { suggestion } = product;
        const label = `${product.name} (${product.sku})`;
        return (
          <tbody key={product.id}>
            <tr>
              <th scope="rowgroup">
                <Link
                  href={`/urunler/${product.id}/ozet`}
                  prefetch={false}
                  className="name-link"
                >
                  {product.name}
                </Link>{" "}
                <span className="sku muted block">{product.sku}</span>
              </th>
              <td data-label="Durum">
                <StatusBadge status={stockStatus(product)} />
              </td>
              <td data-label="Mevcut stok" className="number">
                {adet(product.stock)}
              </td>
              <td data-label="Günlük ortalama" className="number">
                {average}
              </td>
              <td data-label="Yaklaşık yeterlilik" className="number">
                {daysLeft}
              </td>
              <td data-label="Önerilen sipariş" className="number">
                {orderOf(product) > 0 ? (
                  <strong className="order-quantity">{order}</strong>
                ) : (
                  order
                )}
              </td>
            </tr>
            <tr className="reason-row">
              <td colSpan={6}>
                <div className="reason">
                  <ul className="reasons">
                    {explain(product).map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                  {suggestion.status === "hesaplandi" && (
                    <div className="reason-links">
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
                        className="text-link"
                        aria-label={`${label}: sayılan çıkışları göster`}
                      >
                        Sayılan çıkışlar
                      </Link>
                      {suggestion.targetDays === 0 && (
                        <Link
                          href={`/urunler/${product.id}`}
                          prefetch={false}
                          className="text-link"
                          aria-label={`${label}: tedarik ve güvenlik günlerini gir`}
                        >
                          Günleri gir
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </td>
            </tr>
          </tbody>
        );
      })}
    </table>
  );
}
