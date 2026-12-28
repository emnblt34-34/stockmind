import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon, type IconName } from "@/components/ui/icon";
import { requireAdmin } from "@/lib/auth/access";

const summaries: { label: string; unit: string; icon: IconName }[] = [
  { label: "Aktif ürün", unit: "ürün", icon: "box" },
  { label: "Toplam stok", unit: "adet", icon: "arrows" },
  { label: "Kritik stoktaki ürün", unit: "ürün", icon: "chart" },
];

export default async function DashboardPage() {
  await requireAdmin();
  return (
    <div className="page-stack">
      <PageHeading
        title="Kontrol paneli"
        description="Ürünlerinize ve stok durumunuza genel bakış."
      />
      <div className="summary-grid">
        {summaries.map(({ label, unit, icon }) => (
          <Card key={label} className="summary-card">
            <div className="summary-label">
              <h2>{label}</h2>
              <Icon name={icon} />
            </div>
            <p className="summary-value">
              <span aria-hidden="true">—</span>
              <span className="sr-only">Henüz veri yok</span>
              <span className="summary-unit">{unit}</span>
            </p>
            <p className="muted">Veriler henüz hazır değil</p>
          </Card>
        ))}
      </div>
      <Card>
        <div className="section-heading">
          <h2>Stok görünümü</h2>
          <span className="muted">Adet bazlı takip</span>
        </div>
        <EmptyState
          title="Stok görünümünüz burada olacak"
          description="Kontrol paneli kullanıma açıldığında güncel stok durumunu bu alanda görebileceksiniz. Şimdilik stok miktarları Ürünler sayfasındadır."
          icon="chart"
        />
      </Card>
      <section aria-labelledby="workspace-title">
        <h2 id="workspace-title" className="section-title">
          Çalışma alanları
        </h2>
        <div className="shortcut-grid">
          <Link className="card shortcut" href="/urunler">
            <Icon name="box" />
            <h3>Ürünler</h3>
            <p>Ürün ve kategori kayıtlarınıza ayrılan alan.</p>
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
