import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { ProductTable } from "@/components/products/product-table";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { requireAdmin } from "@/lib/auth/access";
import { listProducts } from "@/lib/products/data";

export const metadata: Metadata = { title: "Ürünler" };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ eklenen?: string | string[] }>;
}) {
  const { token } = await requireAdmin();
  const products = await listProducts(token);
  const { eklenen } = await searchParams;
  // The message is built from the stored row, never from the address itself.
  const added = products.find((product) => product.id === eklenen);
  const active = products.filter((product) => !product.archived).length;
  const archived = products.length - active;

  return (
    <div className="page-stack">
      <PageHeading
        title="Ürünler"
        description="Ürün, SKU, kategori ve stok bilgilerini tek yerde izleyin."
      />
      {added && (
        <Notice id="urun-eklendi" ok focusKey={added.id}>
          “{added.name}” ({added.sku}) eklendi.
        </Notice>
      )}
      <div className="page-actions">
        <Link href="/urunler/yeni" className="button button-primary">
          Yeni ürün ekle
        </Link>
        <Link href="/urunler/kategoriler" className="text-link">
          Kategorileri yönet →
        </Link>
        <Link href="/hareketler" className="text-link">
          Stok hareketi ekle →
        </Link>
      </div>
      <Card>
        <div className="section-heading">
          <h2>Ürün listesi</h2>
          <span className="muted">
            {active} etkin ürün{archived > 0 && ` · ${archived} arşivde`}
          </span>
        </div>
        {products.length === 0 ? (
          <EmptyState
            title="Henüz ürün yok"
            description="İlk ürününüzü “Yeni ürün ekle” ile kaydedin."
          />
        ) : (
          <ProductTable products={products} />
        )}
      </Card>
      <p className="muted">
        Stok miktarı buradan değiştirilmez; yalnız stok hareketiyle güncellenir.
      </p>
    </div>
  );
}
