import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { ProductForm } from "@/components/products/product-form";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireAdmin } from "@/lib/auth/access";
import { listCategoryOptions, listSupplierOptions } from "@/lib/products/data";

export const metadata: Metadata = { title: "Yeni ürün" };

export default async function NewProductPage() {
  const { token } = await requireAdmin();
  const [categories, suppliers] = await Promise.all([
    listCategoryOptions(token),
    listSupplierOptions(token),
  ]);
  return (
    <div className="page-stack">
      <Link href="/urunler" className="text-link">
        ← Ürünlere dön
      </Link>
      <PageHeading
        title="Yeni ürün"
        description="Yeni ürün 0 adet stokla başlar. Açılış stoğu ayrıca stok hareketi olarak girilir."
      />
      {categories.length === 0 ? (
        <Card>
          <EmptyState
            title="Önce bir kategori ekleyin"
            description="Her ürün bir kategoriye bağlıdır. Kategori ekledikten sonra bu sayfaya dönün."
          >
            <Link href="/urunler/kategoriler" className="button button-primary">
              Kategorilere git
            </Link>
          </EmptyState>
        </Card>
      ) : (
        <ProductForm categories={categories} suppliers={suppliers} />
      )}
    </div>
  );
}
