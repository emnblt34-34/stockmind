import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { MovementForm } from "@/components/movements/movement-form";
import { MovementHistory } from "@/components/movements/movement-history";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireAdmin } from "@/lib/auth/access";
import { type RawParams, readParam } from "@/lib/lists/params";
import { listMovementProducts } from "@/lib/movements/data";

export const metadata: Metadata = { title: "Stok hareketleri" };

export default async function MovementsPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  const { token } = await requireAdmin();
  const raw = await searchParams;
  const products = await listMovementProducts(token);
  const active = products.filter((product) => !product.archived);
  const selected = readParam(raw, "urun");
  return (
    <div className="page-stack">
      <PageHeading
        title="Stok hareketleri"
        description="Stok girişi, çıkışı, açılış stoğu ve sayım düzeltmelerini kaydedin."
      />
      {active.length === 0 ? (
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
          products={active}
          productId={active.find((product) => product.id === selected)?.id}
          requestId={randomUUID()}
        />
      )}
      {products.length > 0 && <MovementHistory raw={raw} products={products} />}
    </div>
  );
}
