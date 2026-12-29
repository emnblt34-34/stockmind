import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { InvoiceForm } from "@/components/invoices/invoice-form";
import { NoProducts } from "@/components/layout/no-products";
import { PageHeading } from "@/components/layout/page-heading";
import { requireAdmin } from "@/lib/auth/access";
import { readInvoiceStart } from "@/lib/invoices/data";
import { listPickerProducts, listSupplierOptions } from "@/lib/products/data";

export const metadata: Metadata = { title: "Fatura ekle" };

export default async function NewInvoicePage() {
  const { token } = await requireAdmin();
  const [products, suppliers, start] = await Promise.all([
    listPickerProducts(token),
    listSupplierOptions(token),
    readInvoiceStart(token),
  ]);
  return (
    <div className="page-stack">
      <Link href="/faturalar" className="text-link">
        ← Faturalara dön
      </Link>
      <PageHeading
        title="Fatura ekle"
        description="Elinizdeki faturayı kaydedin; KDV ve toplam kendiliğinden hesaplanır."
      />
      {products.length === 0 ? (
        <NoProducts />
      ) : (
        <InvoiceForm
          requestId={randomUUID()}
          products={products}
          suppliers={suppliers.map(({ name }) => name)}
          today={start.today}
          nextNumber={start.next}
        />
      )}
    </div>
  );
}
