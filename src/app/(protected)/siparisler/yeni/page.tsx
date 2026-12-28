import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { NoProducts } from "@/components/layout/no-products";
import { PageHeading } from "@/components/layout/page-heading";
import { OrderForm } from "@/components/orders/order-form";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireAdmin } from "@/lib/auth/access";
import { type RawParams, readParam } from "@/lib/lists/params";
import { readNeeds } from "@/lib/orders/needs";
import { listPickerProducts, listSupplierOptions } from "@/lib/products/data";
import { priceText } from "@/lib/validation/money";

export const metadata: Metadata = { title: "Yeni sipariş" };

export default async function NewOrderPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  const { token } = await requireAdmin();
  const [raw, products, suppliers, needs] = await Promise.all([
    searchParams,
    listPickerProducts(token),
    listSupplierOptions(token),
    readNeeds(token),
  ]);
  const wanted = readParam(raw, "tedarikci");
  const product = products.find(({ id }) => id === readParam(raw, "urun"));
  const supplierId =
    suppliers.find(({ id }) => id === (wanted || product?.supplierId))?.id ??
    (suppliers.length === 1 ? suppliers[0].id : "");
  const need = needs.find(({ id }) => id === product?.id)?.quantity ?? 0;
  return (
    <div className="page-stack">
      <Link href="/siparisler" className="text-link">
        ← Siparişlere dön
      </Link>
      <PageHeading
        title="Yeni sipariş"
        description="Tedarikçiyi seçin, ürünleri ekleyin; isterseniz taslak olarak saklayın."
      />
      {products.length === 0 ? (
        <NoProducts />
      ) : suppliers.length === 0 ? (
        <Card>
          <EmptyState
            icon="truck"
            title="Önce bir tedarikçi ekleyin"
            description="Sipariş bir tedarikçiye verilir. Yalnız firma adını yazmanız yeterli."
          >
            <Link href="/tedarikciler/yeni" className="button button-primary">
              Tedarikçi ekle
            </Link>
          </EmptyState>
        </Card>
      ) : (
        <OrderForm
          orderId={randomUUID()}
          products={products}
          suppliers={suppliers}
          needs={needs}
          revision={0}
          initial={{
            supplierId,
            expectedOn: "",
            note: "",
            lines: product
              ? [
                  {
                    id: product.id,
                    quantity: need > 0 ? String(need) : "",
                    price: priceText(product.purchasePrice),
                  },
                ]
              : [],
          }}
        />
      )}
    </div>
  );
}
