import type { Metadata } from "next";
import { PageHeading } from "@/components/layout/page-heading";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireAdmin } from "@/lib/auth/access";

export const metadata: Metadata = { title: "Stok hareketleri" };

export default async function MovementsPage() {
  await requireAdmin();
  return (
    <div className="page-stack">
      <PageHeading
        title="Stok hareketleri"
        description="Adet bazlı stok girişlerini, çıkışlarını ve hareket geçmişini izleyin."
      />
      <Card>
        <EmptyState
          icon="arrows"
          title="Hareket alanı hazırlanıyor"
          description="Stok işlemleri kullanıma açıldığında ürün, miktar (adet), hareket türü ve tarih bilgileri burada yer alacak. Bu önizlemede stok değişmez."
        />
      </Card>
    </div>
  );
}
