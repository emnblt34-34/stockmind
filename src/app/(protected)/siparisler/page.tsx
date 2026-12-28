import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { Pagination } from "@/components/lists/pagination";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireAdmin } from "@/lib/auth/access";
import {
  formatDay,
  listHref,
  parsePage,
  type RawParams,
  readParam,
} from "@/lib/lists/params";
import { adet } from "@/lib/movements/input";
import { listOrders } from "@/lib/orders/data";
import { describeOrder, isOrderStatus, orderStatuses } from "@/lib/orders/view";
import { formatMoney } from "@/lib/validation/money";

export const metadata: Metadata = { title: "Siparişler" };

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  const { token } = await requireAdmin();
  const raw = await searchParams;
  const wanted = readParam(raw, "durum");
  const status = isOrderStatus(wanted) ? wanted : null;
  const { orders, today, total, all, page, pages } = await listOrders(
    token,
    status,
    null,
    parsePage(raw),
  );
  return (
    <div className="page-stack">
      <PageHeading
        title="Siparişler"
        description="Tedarikçilere verdiğiniz siparişler ve gelmeleri."
        guide={[
          "“Yeni sipariş” ile tedarikçiyi seçin; önerilen ürünleri tek tuşla ekleyin.",
          "Siparişi yazdırıp veya telefonla tedarikçiye iletin, “verildi” olarak kaydedin.",
          "Mal gelince siparişi açıp gelen adedi yazın. Stok kendiliğinden artar.",
        ]}
      >
        <Link href="/siparisler/yeni" className="button button-primary">
          Yeni sipariş
        </Link>
      </PageHeading>
      <nav aria-label="Sipariş durumu" className="tabs">
        {[["", "Hepsi"], ...Object.entries(orderStatuses)].map(
          ([value, label]) => (
            <Link
              key={value}
              href={listHref("/siparisler", { durum: value })}
              prefetch={false}
              aria-current={value === (status ?? "") ? "true" : undefined}
            >
              {label}
            </Link>
          ),
        )}
      </nav>
      <Card>
        {orders.length === 0 ? (
          <EmptyState
            icon="cart"
            title={all === 0 ? "Henüz sipariş yok" : "Bu durumda sipariş yok"}
            description={
              all === 0
                ? "İlk siparişinizi hazırlayın. Taslak olarak saklayıp sonra tamamlayabilirsiniz."
                : "Yukarıdan başka bir durum seçin."
            }
          />
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Sipariş</th>
                  <th scope="col">Durum</th>
                  <th scope="col">Beklenen gün</th>
                  <th scope="col" className="number">
                    Gelen / istenen
                  </th>
                  <th scope="col" className="number">
                    Tutar
                  </th>
                  <th scope="col">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <th scope="row">
                      {order.supplier}{" "}
                      <span className="muted block">
                        #{order.number} · {order.lines} ürün
                      </span>
                    </th>
                    <td data-label="Durum">
                      <StatusBadge status={describeOrder(order, today)} />
                    </td>
                    <td data-label="Beklenen gün">
                      {order.expectedOn ? formatDay(order.expectedOn) : "—"}
                    </td>
                    <td data-label="Gelen / istenen" className="number">
                      {order.received.toLocaleString("tr-TR")} /{" "}
                      {adet(order.quantity)}
                    </td>
                    <td data-label="Tutar" className="number">
                      {order.total === null ? "—" : formatMoney(order.total)}
                    </td>
                    <td>
                      <Link
                        href={`/siparisler/${order.id}`}
                        prefetch={false}
                        className="button button-secondary"
                        aria-label={`${order.number} numaralı siparişi aç`}
                      >
                        Aç
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination
              label="Sipariş sayfaları"
              unit="sipariş"
              page={page}
              pages={pages}
              total={total}
              href={(sayfa) =>
                listHref("/siparisler", { durum: status, sayfa })
              }
            />
          </>
        )}
      </Card>
    </div>
  );
}
