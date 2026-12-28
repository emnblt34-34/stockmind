import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { QuickForm } from "@/components/batches/quick-form";
import { NoProducts } from "@/components/layout/no-products";
import { PageHeading } from "@/components/layout/page-heading";
import { requireAdmin } from "@/lib/auth/access";
import { type RawParams, readParam } from "@/lib/lists/params";
import { listPickerProducts } from "@/lib/products/data";

export const metadata: Metadata = { title: "Hızlı işlem" };

export default async function QuickPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  const { token } = await requireAdmin();
  const raw = await searchParams;
  const products = await listPickerProducts(token);
  const mode = readParam(raw, "islem") === "giris" ? "in" : "out";
  const wanted = readParam(raw, "urun");
  const productId = products.find(({ id }) => id === wanted)?.id;
  return (
    <div className="page-stack">
      <PageHeading
        title="Hızlı işlem"
        description="Birden çok ürünü tek seferde satın veya stoğa girin."
        guide={[
          "Satış mı, mal girişi mi yaptığınızı seçin.",
          "Barkodu okutun ya da ürünün adını yazıp listeden seçin.",
          "Adetleri kontrol edin ve kaydedin. Yanlış kayıt silinmez; Stok hareketleri sayfasından düzeltme yapılır.",
        ]}
      />
      {products.length === 0 ? (
        <NoProducts />
      ) : (
        <QuickForm
          // Another task or product from the menu starts an empty list.
          key={`${mode}-${productId}`}
          products={products}
          mode={mode}
          productId={productId}
          requestId={randomUUID()}
        />
      )}
    </div>
  );
}
