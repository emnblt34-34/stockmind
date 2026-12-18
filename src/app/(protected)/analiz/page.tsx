import type { Metadata } from "next";
import { PageHeading } from "@/components/layout/page-heading";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireAdmin } from "@/lib/auth/access";

export const metadata: Metadata = { title: "Analiz" };

export default async function AnalysisPage() {
  await requireAdmin();
  return (
    <div className="page-stack">
      <PageHeading
        title="Analiz"
        description="Stok kararlarınızı geçmiş hareketlerle değerlendirin."
      />
      <Card>
        <EmptyState
          icon="chart"
          title="Analiz alanı hazırlanıyor"
          description="Hareket verileri hazır olduğunda dönem bilgisiyle birlikte stok değerlendirmelerini burada görebileceksiniz. Bu önizlemede hesaplama veya sipariş önerisi üretilmez."
        />
      </Card>
    </div>
  );
}
