import type { Metadata } from "next";
import { PageHeading } from "@/components/layout/page-heading";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireAdmin } from "@/lib/auth/access";

export const metadata: Metadata = { title: "Ürünler" };

export default async function ProductsPage() {
  await requireAdmin();
  return (
    <div className="page-stack">
      <PageHeading
        title="Ürünler"
        description="Ürün, SKU, kategori ve stok bilgilerini tek yerde izleyin."
      />
      <Card>
        <EmptyState
          title="Ürün alanı hazırlanıyor"
          description="Ürün ve kategori kayıtları kullanıma açıldığında listenizi burada görebileceksiniz. Bu önizlemede ürün eklenmez."
        />
      </Card>
    </div>
  );
}
