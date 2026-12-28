import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { SupplierForm } from "@/components/suppliers/supplier-form";
import { requireAdmin } from "@/lib/auth/access";

export const metadata: Metadata = { title: "Tedarikçi ekle" };

export default async function NewSupplierPage() {
  await requireAdmin();
  return (
    <div className="page-stack">
      <Link href="/tedarikciler" className="text-link">
        ← Tedarikçilere dön
      </Link>
      <PageHeading
        title="Tedarikçi ekle"
        description="Yalnız firma adı zorunludur; diğerlerini sonra da yazabilirsiniz."
      />
      <SupplierForm />
    </div>
  );
}
