import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { ImportForm } from "@/components/products/import-form";
import { requireAdmin } from "@/lib/auth/access";

export const metadata: Metadata = { title: "Excel'den ürün ekle" };

export default async function ImportPage() {
  await requireAdmin();
  return (
    <div className="page-stack">
      <Link href="/urunler" className="text-link">
        ← Ürünlere dön
      </Link>
      <PageHeading
        title="Excel'den ürün ekle"
        description="Tablonuzu yapıştırın, kontrol edin, tek seferde ekleyin."
      />
      <ImportForm />
    </div>
  );
}
