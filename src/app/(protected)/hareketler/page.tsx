import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { MovementForm } from "@/components/movements/movement-form";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireAdmin } from "@/lib/auth/access";
import { listMovementProducts } from "@/lib/movements/data";

export const metadata: Metadata = { title: "Stok hareketleri" };

export default async function MovementsPage({
  searchParams,
}: {
  searchParams: Promise<{ urun?: string | string[] }>;
}) {
  const { token } = await requireAdmin();
  const products = await listMovementProducts(token);
  const { urun } = await searchParams;
  const selected = products.find((product) => product.id === urun);
  return (
    <div className="page-stack">
      <PageHeading
        title="Stok hareketleri"
        description="Açılış stoğunu, stok girişlerini ve çıkışlarını kaydedin. Düzeltme ve hareket geçmişi henüz açık değil."
      />
      {products.length === 0 ? (
        <Card>
          <EmptyState
            icon="arrows"
            title="Etkin ürün yok"
            description="Stok hareketi bir ürüne kaydedilir. Yeni bir ürün ekleyin veya arşivdeki bir ürünü arşivden çıkarın."
          />
          <div className="form-section">
            <Link href="/urunler" className="button button-primary self-center">
              Ürünlere git
            </Link>
          </div>
        </Card>
      ) : (
        <MovementForm
          products={products}
          productId={selected?.id}
          requestId={randomUUID()}
        />
      )}
    </div>
  );
}
