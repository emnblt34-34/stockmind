import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MovementChart } from "@/components/dashboard/movement-chart";
import { PageHeading } from "@/components/layout/page-heading";
import { StockChart } from "@/components/overview/stock-chart";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { readAnalysis } from "@/lib/analysis/data";
import { orderOf } from "@/lib/analysis/suggestion";
import { explain, stockStatus } from "@/lib/analysis/view";
import { requireAdmin } from "@/lib/auth/access";
import { listHref } from "@/lib/lists/params";
import { adet } from "@/lib/movements/input";
import { netOrder } from "@/lib/orders/view";
import { readProductOverview } from "@/lib/overview/data";
import { isUuid } from "@/lib/products/input";
import { productStatus } from "@/lib/products/status";
import { formatMoney } from "@/lib/validation/money";

export const metadata: Metadata = { title: "Ürün özeti" };

export default async function ProductOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { token } = await requireAdmin();
  const { id } = await params;
  const found = isUuid(id) ? await readProductOverview(token, id) : null;
  if (!found) notFound();
  const { product, days } = found;
  // The same calculation as on the analysis page, not a second version of it.
  const analyzed = product.archived
    ? undefined
    : (await readAnalysis(token, product.sku, null)).products.find(
        (item) => item.id === product.id,
      );
  const toOrder = analyzed ? netOrder(orderOf(analyzed), product.onOrder) : 0;
  const facts: [string, string][] = [
    ["Kategori", product.category],
    ["Tedarikçi", product.supplier ?? "Belirtilmedi"],
    ["Barkod", product.barcode ?? "Yok"],
    ["Raf yeri", product.shelf ?? "Belirtilmedi"],
    ["Minimum stok", adet(product.minimumStock)],
    [
      "Tedarik + güvenlik",
      `${product.leadTimeDays} + ${product.safetyDays} gün`,
    ],
    [
      "Alış fiyatı",
      product.purchasePrice === null
        ? "Belirtilmedi"
        : formatMoney(product.purchasePrice),
    ],
    [
      "Satış fiyatı",
      product.salePrice === null
        ? "Belirtilmedi"
        : formatMoney(product.salePrice),
    ],
  ];
  return (
    <div className="page-stack">
      <Link href="/urunler" className="text-link">
        ← Ürünlere dön
      </Link>
      <PageHeading title={product.name} description={product.sku}>
        <StatusBadge
          status={
            analyzed
              ? stockStatus(analyzed)
              : productStatus({ ...product, currentStock: product.stock })
          }
        />
        <Link
          href={`/urunler/${product.id}`}
          className="button button-secondary"
        >
          Düzenle
        </Link>
      </PageHeading>
      <dl className="figure-grid">
        <div>
          <dt>Eldeki stok</dt>
          <dd>{adet(product.stock)}</dd>
        </div>
        <div>
          <dt>Yolda</dt>
          <dd>{adet(product.onOrder)}</dd>
        </div>
        <div>
          <dt>Stok maliyeti</dt>
          <dd>
            {product.purchasePrice === null
              ? "—"
              : formatMoney(product.stock * product.purchasePrice)}
          </dd>
        </div>
        <div>
          <dt>Sipariş önerisi</dt>
          <dd>{toOrder > 0 ? adet(toOrder) : "—"}</dd>
        </div>
      </dl>
      {!product.archived && (
        <nav aria-label="Bu ürünle ilgili işlemler" className="action-row">
          <Link
            href={listHref("/hizli-islem", {
              islem: "cikis",
              urun: product.id,
            })}
            className="button button-primary"
          >
            <Icon name="scan" />
            Satış / çıkış
          </Link>
          <Link
            href={listHref("/hizli-islem", {
              islem: "giris",
              urun: product.id,
            })}
            className="button button-secondary"
          >
            <Icon name="plus" />
            Mal girişi
          </Link>
          <Link
            href={listHref("/siparisler/yeni", { urun: product.id })}
            className="button button-secondary"
          >
            <Icon name="cart" />
            Sipariş ver
          </Link>
          <Link
            href={listHref("/hareketler", { urun: product.id })}
            className="button button-secondary"
          >
            <Icon name="arrows" />
            Açılış veya düzeltme
          </Link>
        </nav>
      )}
      <div className="dashboard-grid">
        <Card>
          <div className="section-heading">
            <h2>Stok nasıl değişti?</h2>
          </div>
          <StockChart days={days} minimum={product.minimumStock} />
        </Card>
        <Card>
          <div className="section-heading">
            <h2>Ürün bilgileri</h2>
          </div>
          <dl className="summary-list form-section">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
      {analyzed && (
        <Card>
          <div className="section-heading">
            <h2>Neden bu öneri?</h2>
          </div>
          <div className="form-section">
            <ul className="method-list">
              {explain(analyzed).map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
              {product.onOrder > 0 && orderOf(analyzed) > 0 && (
                <li>
                  {adet(product.onOrder)} zaten yolda; geriye{" "}
                  {toOrder > 0 ? `${adet(toOrder)} kalır.` : "ihtiyaç kalmaz."}
                </li>
              )}
            </ul>
          </div>
        </Card>
      )}
      <Card>
        <div className="section-heading">
          <h2>Son 30 günün girişi ve çıkışı</h2>
          <Link
            href={listHref(
              "/hareketler",
              { gecmisUrun: product.id },
              "#hareket-gecmisi",
            )}
            prefetch={false}
            className="text-link"
          >
            Bütün hareketler
          </Link>
        </div>
        <MovementChart days={days} />
      </Card>
    </div>
  );
}
