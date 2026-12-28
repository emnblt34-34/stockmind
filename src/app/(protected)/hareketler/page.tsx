import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { MovementForm } from "@/components/movements/movement-form";
import { MovementHistory } from "@/components/movements/movement-history";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireAdmin } from "@/lib/auth/access";
import {
  listMovementProducts,
  listRecentMovements,
} from "@/lib/movements/data";

export const metadata: Metadata = { title: "Stok hareketleri" };

export default async function MovementsPage({
  searchParams,
}: {
  searchParams: Promise<{ urun?: string | string[] }>;
}) {
  const { token } = await requireAdmin();
  const [products, history] = await Promise.all([
    listMovementProducts(token),
    listRecentMovements(token),
  ]);
  const { urun } = await searchParams;
  const selected = products.find((product) => product.id === urun);
  return (
    <div className="page-stack">
      <PageHeading
        title="Stok hareketleri"
        description="Stok girişi, çıkışı, açılış stoğu ve sayım düzeltmelerini kaydedin."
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
      {(products.length > 0 || history.total > 0) && (
        <MovementHistory {...history} />
      )}
    </div>
  );
}
