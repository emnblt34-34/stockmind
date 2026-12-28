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
  const selected = readParam(raw, "urun");
  return (
    <div className="page-stack">
      <PageHeading
        title="Stok hareketleri"
        description="Stok girişi, çıkışı, açılış stoğu ve sayım düzeltmelerini kaydedin."
        guide={[
          "Tek bir ürün için türü ve adedi seçip kaydedin. Yeni ürünün elinizdeki stoğu “Açılış stoğu” ile girilir.",
          "Yanlış kayıt silinmez; “Düzeltme girişi” veya “Düzeltme çıkışı” ile gerekçesini yazarak düzeltilir.",
          "Birden çok ürün için “Hızlı işlem”, raf sayımı için “Stok sayımı” daha hızlıdır.",
        ]}
      />
      {products.every((product) => product.archived) ? (
        <Card>
          <EmptyState
            icon="arrows"
            title="Etkin ürün yok"
            description="Stok hareketi bir ürüne kaydedilir. Yeni bir ürün ekleyin veya arşivdeki bir ürünü arşivden çıkarın."
          >
            <Link href="/urunler" className="button button-primary">
              Ürünlere git
            </Link>
          </EmptyState>
        </Card>
      ) : (
        <MovementForm
          products={products}
          productId={
            products.find(({ id, archived }) => id === selected && !archived)
              ?.id
          }
          requestId={randomUUID()}
        />
      )}
      {products.length > 0 && <MovementHistory raw={raw} products={products} />}
    </div>
  );
}
