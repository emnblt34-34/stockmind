import Link from "next/link";
import { Suspense } from "react";
import { MovementChart } from "@/components/dashboard/movement-chart";
import { PeriodChoice } from "@/components/dashboard/period-choice";
import {
  formatTime,
  RecentMovements,
} from "@/components/dashboard/recent-movements";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { TopProducts } from "@/components/dashboard/top-products";
import { PageHeading } from "@/components/layout/page-heading";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { requireAdmin } from "@/lib/auth/access";
import { readDashboard } from "@/lib/dashboard/data";
import { type Period, parsePeriod } from "@/lib/dashboard/view";
import { formatDay, type RawParams } from "@/lib/lists/params";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  await requireAdmin();
  const period = parsePeriod(await searchParams);
  return (
    <div className="page-stack">
      <PageHeading
        title="Kontrol paneli"
        description="Ürünlerinize ve stok durumunuza genel bakış."
      />
      {/* No key: a new period keeps the old figures until its own are ready. */}
      <Suspense
        fallback={
          <Card>
            <p className="list-message muted" role="status">
              Panel verileri yükleniyor…
            </p>
          </Card>
        }
      >
        <DashboardData period={period} />
      </Suspense>
      <section aria-labelledby="workspace-title">
        <h2 id="workspace-title" className="section-title">
          Çalışma alanları
        </h2>
        <div className="shortcut-grid">
          <Link className="card shortcut" href="/urunler">
            <Icon name="box" />
            <h3>Ürünler</h3>
            <p>Ürün ekleyin, düzenleyin ve kategorileri yönetin.</p>
            <span>Ürünlere git →</span>
          </Link>
          <Link className="card shortcut" href="/hareketler">
            <Icon name="arrows" />
            <h3>Stok hareketleri</h3>
            <p>Stok girişi, çıkışı, düzeltme ve hareket geçmişi.</p>
            <span>Hareketlere git →</span>
          </Link>
          <Link className="card shortcut" href="/analiz">
            <Icon name="chart" />
            <h3>Analiz</h3>
            <p>Geçmiş hareketlerden stok değerlendirmeleri.</p>
            <span>Analize git →</span>
          </Link>
        </div>
      </section>
    </div>
  );
}

async function DashboardData({ period }: { period: Period }) {
  const { token } = await requireAdmin();
  const data = await readDashboard(token, period);
  const firstDay = data.days[0].day;
  const lastDay = data.days[data.days.length - 1].day;
  return (
    <>
      <SummaryCards data={data} />
      <section className="page-stack" aria-labelledby="donem">
        <div className="period-heading">
          <div>
            <h2 id="donem">
              Son {period} gün: {formatDay(firstDay)} – {formatDay(lastDay)}
            </h2>
            <p className="muted">
              Bugün de dahildir ve henüz tamamlanmadı. Günler Türkiye saatine
              göredir.
            </p>
          </div>
          <PeriodChoice period={period} />
        </div>
        <div className="dashboard-grid">
          <Card>
            <div className="section-heading">
              <h3>Günlük stok girişi ve çıkışı</h3>
              <p className="muted basis-full">
                Adet olarak. Açılış stoğu ve sayım düzeltmeleri dahil değildir.
              </p>
            </div>
            <MovementChart days={data.days} />
          </Card>
          <Card>
            <div className="section-heading">
              <h3>En çok çıkış yapılan ürünler</h3>
              <p className="muted basis-full">
                Aynı dönemin stok çıkışı; satış geliri değildir.
              </p>
            </div>
            <TopProducts
              products={data.topProducts}
              count={data.issuedProducts}
              firstDay={firstDay}
              lastDay={lastDay}
            />
          </Card>
        </div>
      </section>
      <Card>
        <RecentMovements movements={data.recent} />
      </Card>
      <p className="muted">
        Veriler {formatTime(data.readAt)} itibarıyladır. Güncellemek için
        sayfayı yenileyin.
      </p>
    </>
  );
}
