import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { ReportDownload } from "@/components/reports/report-download";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { addDays } from "@/lib/analysis/suggestion";
import { requireAdmin } from "@/lib/auth/access";
import { formatDay } from "@/lib/lists/params";
import { adet } from "@/lib/movements/input";
import { readValuation } from "@/lib/overview/data";
import {
  ABC_DAYS,
  classify,
  IDLE_DAYS,
  idleProducts,
  stockValue,
  summarize,
} from "@/lib/overview/valuation";
import { formatMoney } from "@/lib/validation/money";

export const metadata: Metadata = { title: "Raporlar" };

const SHOWN = 10;
const percent = new Intl.NumberFormat("tr-TR", {
  style: "percent",
  maximumFractionDigits: 1,
});
const abcTones = { A: "success", B: "info", C: "neutral" } as const;

export default async function ReportsPage() {
  const { token } = await requireAdmin();
  const { today, products } = await readValuation(token);
  if (products.length === 0)
    return (
      <div className="page-stack">
        <PageHeading
          title="Raporlar"
          description="Stoğunuzun değeri ve hangi ürünlere para bağladığınız."
        />
        <Card>
          <EmptyState
            icon="report"
            title="Rapor için ürün gerekli"
            description="Etkin ürünlerinizi ekleyin; alış fiyatı yazdıklarınızın değeri burada hesaplanır."
          >
            <Link href="/urunler/yeni" className="button button-primary">
              Yeni ürün ekle
            </Link>
          </EmptyState>
        </Card>
      </div>
    );
  const summary = summarize(products);
  const classes = classify(products);
  const idle = idleProducts(products, addDays(today, -IDLE_DAYS));
  const idleValue = idle.reduce(
    (sum, product) => sum + (stockValue(product) ?? 0),
    0,
  );
  return (
    <div className="page-stack">
      <PageHeading
        title="Raporlar"
        description="Stoğunuzun değeri ve hangi ürünlere para bağladığınız."
        guide={[
          "Değerler ürünlerin alış fiyatından hesaplanır. Fiyatı yazılmamış ürün toplama girmez ve sayısı belirtilir.",
          "ABC tablosunda A, en çok para dönen az sayıdaki üründür; stoklarını en sık onların kontrol edin.",
          "Hareketsiz ürünler rafta bekleyen paradır; yeniden sipariş vermeden önce buraya bakın.",
        ]}
      />
      <dl className="figure-grid">
        <div>
          <dt>Stok maliyeti</dt>
          <dd>{formatMoney(summary.cost)}</dd>
        </div>
        <div>
          <dt>Hepsi satılırsa fark</dt>
          <dd>{formatMoney(summary.margin)}</dd>
        </div>
        <div>
          <dt>{IDLE_DAYS} gündür çıkmayan</dt>
          <dd>
            {idle.length} ürün
            {idleValue > 0 && (
              <span className="muted block">{formatMoney(idleValue)}</span>
            )}
          </dd>
        </div>
        <div>
          <dt>Alış fiyatı eksik</dt>
          <dd>{summary.unpriced} ürün</dd>
        </div>
      </dl>
      <p className="muted">
        “Fark”, iki fiyatı da yazılmış ürünlerde satış ile alış fiyatı
        arasındaki farktır. Vergi, kira ve indirimler düşülmediği için kâr
        değildir.
      </p>
      <Card>
        <div className="section-heading">
          <h2>Para hangi kategoride?</h2>
        </div>
        <ul className="bar-list">
          {summary.categories.map((category) => (
            <li key={category.name}>
              <div className="top-product">
                <span>
                  <strong>{category.name}</strong>{" "}
                  <span className="muted">
                    {category.products} ürün · {adet(category.stock)}
                  </span>
                </span>
                <strong>{formatMoney(category.value)}</strong>
              </div>
              <div className="top-track" aria-hidden="true">
                <span
                  className="chart-stock"
                  style={{
                    width: `${summary.cost > 0 ? (category.value / summary.cost) * 100 : 0}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <div className="section-heading">
          <h2>En önemli ürünler (ABC)</h2>
          <p className="muted basis-full">
            Son {ABC_DAYS} günde çıkan ürünlerin maliyetine göre. A: toplamın
            ilk %80'i, B: sonraki %15'i, C: kalanı.
          </p>
        </div>
        {classes.length === 0 ? (
          <p className="list-message muted">
            Sınıflandırma için alış fiyatı yazılmış ve çıkışı olan ürün gerekli.
          </p>
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Ürün</th>
                  <th scope="col">Sınıf</th>
                  <th scope="col" className="number">
                    Çıkan
                  </th>
                  <th scope="col" className="number">
                    Maliyeti
                  </th>
                  <th scope="col" className="number">
                    Payı
                  </th>
                </tr>
              </thead>
              <tbody>
                {classes
                  .slice(0, SHOWN)
                  .map(({ product, value, share, abc }) => (
                    <tr key={product.id}>
                      <th scope="row">
                        <Link
                          href={`/urunler/${product.id}/ozet`}
                          prefetch={false}
                          className="name-link"
                        >
                          {product.name}
                        </Link>
                      </th>
                      <td data-label="Sınıf">
                        <Badge tone={abcTones[abc]}>{abc} sınıfı</Badge>
                      </td>
                      <td data-label="Çıkan" className="number">
                        {adet(product.issued)}
                      </td>
                      <td data-label="Maliyeti" className="number">
                        {formatMoney(value)}
                      </td>
                      <td data-label="Payı" className="number">
                        {percent.format(share)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {classes.length > SHOWN && (
              <p className="list-message muted">
                {classes.length} üründen ilk {SHOWN} tanesi. Hepsi aşağıdaki CSV
                raporunda.
              </p>
            )}
          </>
        )}
      </Card>
      <Card>
        <div className="section-heading">
          <h2>Rafta bekleyenler</h2>
          <p className="muted basis-full">
            En az {IDLE_DAYS} gündür izlenen, stoğu olan ama {IDLE_DAYS} gündür
            çıkışı olmayan ürünler.
          </p>
        </div>
        {idle.length === 0 ? (
          <p className="list-message muted">Hareketsiz ürün yok.</p>
        ) : (
          <ul className="row-list">
            {idle.slice(0, SHOWN).map((product) => (
              <li key={product.id}>
                <div className="row-main">
                  <Link
                    href={`/urunler/${product.id}/ozet`}
                    prefetch={false}
                    className="name-link"
                  >
                    {product.name}
                  </Link>
                  <span className="muted">
                    {product.lastIssue
                      ? `Son çıkış ${formatDay(product.lastIssue)}`
                      : "Hiç çıkış olmadı"}
                  </span>
                </div>
                <span>
                  {adet(product.stock)}
                  {stockValue(product) !== null &&
                    ` · ${formatMoney(stockValue(product) ?? 0)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
        {idle.length > SHOWN && (
          <p className="list-message muted">
            {idle.length} üründen en pahalı {SHOWN} tanesi gösteriliyor.
          </p>
        )}
      </Card>
      <Card>
        <div className="section-heading">
          <h2>Dosya olarak indirin</h2>
        </div>
        <div className="form-section">
          <p>
            Bu sayfadaki bütün ürünler, fiyatlar ve ABC sınıfları tek dosyada.
          </p>
          <ReportDownload
            report="degerleme"
            values={{}}
            total={products.length}
            unit="ürün"
          />
          <ul className="job-list">
            {[
              ["/urunler#urun-listesi", "box", "Ürün listesi", "stok"],
              [
                "/hareketler#hareket-gecmisi",
                "arrows",
                "Hareket geçmişi",
                "stok",
              ],
              ["/analiz#stok-onerileri", "chart", "Sipariş önerileri", "rapor"],
            ].map(([href, icon, label, area]) => (
              <li key={href}>
                <Link href={href} className="find-item">
                  <span className={`tile area-${area}`}>
                    <Icon name={icon as "box"} />
                  </span>
                  <span className="find-item-text">
                    <strong>{label}</strong>
                    <span className="muted">
                      Sayfada filtreleyip “CSV indir”e basın.
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Card>
    </div>
  );
}
