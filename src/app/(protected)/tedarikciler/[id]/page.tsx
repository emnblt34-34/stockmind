import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/layout/page-heading";
import {
  DeleteSupplier,
  SupplierForm,
} from "@/components/suppliers/supplier-form";
import { requireAdmin } from "@/lib/auth/access";
import { isUuid } from "@/lib/products/input";
import { getSupplier } from "@/lib/suppliers/data";

export const metadata: Metadata = { title: "Tedarikçiyi düzenle" };

export default async function SupplierPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { token } = await requireAdmin();
  const { id } = await params;
  const supplier = isUuid(id) ? await getSupplier(token, id) : null;
  if (!supplier) notFound();
  return (
    <div className="page-stack">
      <Link href="/tedarikciler" className="text-link">
        ← Tedarikçilere dön
      </Link>
      <PageHeading
        title="Tedarikçiyi düzenle"
        description={`${supplier.name} · ${supplier.products} ürün, ${supplier.orders} sipariş`}
      />
      <SupplierForm
        id={supplier.id}
        supplier={{
          name: supplier.name,
          contact: supplier.contact ?? "",
          phone: supplier.phone ?? "",
          email: supplier.email ?? "",
          note: supplier.note ?? "",
        }}
      />
      <DeleteSupplier id={supplier.id} />
    </div>
  );
}
