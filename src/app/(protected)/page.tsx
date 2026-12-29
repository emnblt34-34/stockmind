import Link from "next/link";
import { Suspense } from "react";
import { MovementChart } from "@/components/dashboard/movement-chart";
import { PeriodChoice } from "@/components/dashboard/period-choice";
import {
  formatTime,
  RecentMovements,
} from "@/components/dashboard/recent-movements";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { FirstSteps, Today } from "@/components/dashboard/today";
import { TopProducts } from "@/components/dashboard/top-products";
import { PageHeading } from "@/components/layout/page-heading";
import { Card } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { requireAdmin } from "@/lib/auth/access";
import { readDashboard } from "@/lib/dashboard/data";
import { type Period, parsePeriod } from "@/lib/dashboard/view";
import { formatDay, type RawParams } from "@/lib/lists/params";
import type { Area } from "@/lib/navigation";
import { readTasks } from "@/lib/overview/data";
import { formatMoney } from "@/lib/validation/money";

const actions: { href: string; label: string; icon: IconName; area: Area }[] = [
  {
    href: "/hizli-islem?islem=cikis",
    label: "Satış yap",
    icon: "scan",
    area: "stok",
  },
  {
    href: "/hizli-islem?islem=giris",
    label: "Mal girişi",
    icon: "download",
    area: "stok",
  },
  {
    href: "/siparisler/yeni",
    label: "Sipariş ver",
    icon: "cart",
    area: "tedarik",
  },
  { href: "/sayim", label: "Stok say", icon: "check", area: "stok" },
  { href: "/urunler/yeni", label: "Ürün ekle", icon: "plus", area: "genel" },
  {
    href: "/faturalar/yeni",
    label: "Fatura ekle",
    icon: "money",
    area: "tedarik",
  },
];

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
      <nav aria-label="Hızlı işlemler" className="quick-actions">
        {actions.map(({ href, label, icon, area }) => (
          <Link key={href} href={href} className="card quick-action">
            <span className={`tile area-${area}`}>
              <Icon name={icon} />
            </span>
            {label}
          </Link>
        ))}
      </nav>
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
    </div>
  );
}

async function DashboardData({ period }: { period: Period }) {
  const { token } = await requireAdmin();
  const [data, tasks] = await Promise.all([
    readDashboard(token, period),
    readTasks(token),
  ]);
  const firstDay = data.days[0].day;
  const lastDay = data.days[data.days.length - 1].day;
  return (
    <>
      {tasks.movements === 0 ? (
        <FirstSteps tasks={tasks} />
      ) : (
        <Today tasks={tasks} />
      )}
      <SummaryCards data={data} />
      {tasks.products > tasks.unpriced && (
        <Link href="/raporlar" prefetch={false} className="card value-strip">
          <span className="tile area-rapor">
            <Icon name="money" />
          </span>
          <span className="find-item-text">
            <strong>Stoğunuzun maliyeti {formatMoney(tasks.cost)}</strong>
            <span className="muted">
              {tasks.unpriced > 0
                ? `Alış fiyatı yazılmamış ${tasks.unpriced} ürün dahil değil.`
                : "Kategori ve ürün dağılımı için raporlara bakın."}
            </span>
          </span>
        </Link>
      )}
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
