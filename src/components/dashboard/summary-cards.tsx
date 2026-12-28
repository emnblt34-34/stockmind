import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import type { Dashboard } from "@/lib/dashboard/data";
import { listHref } from "@/lib/lists/params";
import { adet } from "@/lib/movements/input";

function SummaryCard({
  label,
  value,
  unit,
  icon,
  critical = false,
  children,
}: {
  label: string;
  value: number;
  unit: string;
  icon: IconName;
  critical?: boolean;
  children: ReactNode;
}) {
  return (
    <Card className={`summary-card ${critical ? "summary-critical" : ""}`}>
      <div className="summary-label">
        <h2>{label}</h2>
        <Icon name={icon} />
      </div>
      <p className="summary-value">
        {value.toLocaleString("tr-TR")}{" "}
        <span className="summary-unit">{unit}</span>
      </p>
      {children}
    </Card>
  );
}

export function SummaryCards({ data }: { data: Dashboard }) {
  return (
    <div className="summary-grid">
      <SummaryCard
        label="Aktif ürün"
        value={data.activeProducts}
        unit="ürün"
        icon="box"
      >
        <p className="muted">Arşivdeki ürünler sayılmaz.</p>
      </SummaryCard>
      <SummaryCard
        label="Eldeki toplam stok"
        value={data.totalStock}
        unit="adet"
        icon="arrows"
      >
        <p className="muted">
          Aktif ürünlerin stok toplamı.
          {data.archivedStock > 0 &&
            ` Arşivdeki ürünlerde ayrıca ${adet(data.archivedStock)} var.`}
        </p>
      </SummaryCard>
      <SummaryCard
        label="Kritik stoktaki ürün"
        value={data.critical}
        unit="ürün"
        icon="info"
        critical={data.critical > 0}
      >
        {data.critical > 0 ? (
          <>
            <p className="muted">
              Stoğu minimuma eşit veya altında.
              {data.outOfStock > 0 &&
                ` ${data.outOfStock.toLocaleString("tr-TR")} tanesinin stoğu bitti.`}
            </p>
            <Link
              href={listHref("/urunler", { stok: "kritik" }, "#urun-listesi")}
              prefetch={false}
              className="text-link summary-link"
            >
              Kritik ürünleri göster
            </Link>
          </>
        ) : (
          <p className="muted">Stoğu minimuma inmiş ürün yok.</p>
        )}
      </SummaryCard>
    </div>
  );
}
