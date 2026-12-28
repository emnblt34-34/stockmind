import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/layout/page-heading";
import { ArchiveForm } from "@/components/products/archive-form";
import { ProductForm } from "@/components/products/product-form";
import { Card } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/access";
import { getProductForEdit } from "@/lib/products/data";
import { isUuid } from "@/lib/products/input";

export const metadata: Metadata = { title: "Ürünü düzenle" };

const dateTime = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { token } = await requireAdmin();
  const { id } = await params;
  const found = isUuid(id) ? await getProductForEdit(token, id) : null;
  if (!found) notFound();
  const { product, categories } = found;
  return (
    <div className="page-stack">
      <Link href="/urunler" className="text-link">
        ← Ürünlere dön
      </Link>
      <PageHeading
        title="Ürünü düzenle"
        description={`${product.name} · ${product.sku}`}
      />
      <ProductForm
        id={product.id}
        product={{
          name: product.name,
          sku: product.sku,
          categoryId: product.categoryId,
          minimumStock: String(product.minimumStock),
          leadTimeDays: String(product.leadTimeDays),
          safetyDays: String(product.safetyDays),
        }}
        categories={categories}
      />
      <Card>
        <div className="section-heading">
          <h2>Mevcut stok</h2>
          <strong>{product.currentStock.toLocaleString("tr-TR")} adet</strong>
        </div>
        <div className="form-section">
          <p className="muted">
            Salt okunur. Stok yalnız stok hareketiyle değişir; böylece her
            değişikliğin nedeni ve zamanı kayıtlı kalır.
          </p>
          {!product.archivedAt && (
            <Link href={`/hareketler?urun=${product.id}`} className="text-link">
              Bu ürüne stok hareketi ekle →
            </Link>
          )}
        </div>
      </Card>
      <ArchiveForm
        id={product.id}
        archivedOn={product.archivedAt && dateTime.format(product.archivedAt)}
      />
    </div>
  );
}
