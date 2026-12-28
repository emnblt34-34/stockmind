import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { ProductList } from "@/components/products/product-list";
import { Notice } from "@/components/ui/notice";
import { requireAdmin } from "@/lib/auth/access";
import { listHref, type RawParams, readParam } from "@/lib/lists/params";
import { getProductLabel, listCategoryOptions } from "@/lib/products/data";
import { isUuid } from "@/lib/products/input";

export const metadata: Metadata = { title: "Ürünler" };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  const { token } = await requireAdmin();
  const raw = await searchParams;
  const addedId = readParam(raw, "eklenen");
  const [categories, added] = await Promise.all([
    listCategoryOptions(token),
    // The message is built from the stored row, never from the address itself.
    isUuid(addedId) ? getProductLabel(token, addedId) : null,
  ]);

  return (
    <div className="page-stack">
      <PageHeading
        title="Ürünler"
        description="Ürün, SKU, kategori ve stok bilgilerini tek yerde izleyin."
        guide={[
          "“Yeni ürün ekle” ile tek tek, “Excel'den ekle” ile listenizi topluca girin.",
          "Ürünün adına tıklayınca stok geçmişini ve sipariş durumunu görürsünüz.",
          "Fiyat, barkod veya eşik değiştirmek için “Düzenle”yi kullanın.",
        ]}
      />
      {added && (
        <Notice id="urun-eklendi" ok focusKey={addedId}>
          “{added.name}” ({added.sku}) eklendi.{" "}
          <Link
            href={listHref("/urunler", { ara: added.sku }, "#urun-listesi")}
            className="notice-link"
          >
            Listede göster
          </Link>
        </Notice>
      )}
      <div className="page-actions">
        <Link href="/urunler/yeni" className="button button-primary">
          Yeni ürün ekle
        </Link>
        <Link href="/urunler/ice-aktar" className="button button-secondary">
          Excel'den ekle
        </Link>
        <Link href="/urunler/kategoriler" className="text-link">
          Kategorileri yönet →
        </Link>
        <Link href="/hareketler" className="text-link">
          Stok hareketi ekle →
        </Link>
      </div>
      <ProductList raw={raw} categories={categories} />
      <p className="muted">
        Stok miktarı buradan değiştirilmez; yalnız stok hareketiyle güncellenir.
      </p>
    </div>
  );
}
