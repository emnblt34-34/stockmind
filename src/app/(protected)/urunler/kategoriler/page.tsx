import type { Metadata } from "next";
import Link from "next/link";
import { CategoryManager } from "@/components/categories/category-manager";
import { PageHeading } from "@/components/layout/page-heading";
import { requireAdmin } from "@/lib/auth/access";
import { listCategories } from "@/lib/categories/data";

export const metadata: Metadata = { title: "Kategoriler" };

export default async function CategoriesPage() {
  const { token } = await requireAdmin();
  const categories = await listCategories(token);
  return (
    <div className="page-stack">
      <Link href="/urunler" className="text-link">
        ← Ürünlere dön
      </Link>
      <PageHeading
        title="Kategoriler"
        description="Ürünlerinizi gruplamak için kategori ekleyin ve düzenleyin."
      />
      <CategoryManager categories={categories} />
    </div>
  );
}
