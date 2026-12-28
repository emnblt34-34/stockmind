import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { CountForm } from "@/components/batches/count-form";
import { NoProducts } from "@/components/layout/no-products";
import { PageHeading } from "@/components/layout/page-heading";
import { requireAdmin } from "@/lib/auth/access";
import { listCategoryOptions, listPickerProducts } from "@/lib/products/data";

export const metadata: Metadata = { title: "Stok sayımı" };

export default async function CountPage() {
  const { token } = await requireAdmin();
  const [products, categories] = await Promise.all([
    listPickerProducts(token),
    listCategoryOptions(token),
  ]);
  return (
    <div className="page-stack">
      <PageHeading
        title="Stok sayımı"
        description="Raftaki adedi yazın; kayıtla farkını uygulama hesaplayıp düzeltsin."
        guide={[
          "Bir kategori veya raf seçip ürünleri sayın.",
          "Saydığınız adedi yazın. Farkı değil, gördüğünüz toplamı yazın.",
          "Özeti kontrol edip kaydedin. Siz sayarken satış olursa uygulama sizi uyarır.",
        ]}
      />
      {products.length === 0 ? (
        <NoProducts />
      ) : (
        <CountForm
          products={products}
          categories={categories}
          requestId={randomUUID()}
        />
      )}
    </div>
  );
}
