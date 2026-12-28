import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { requireAdmin } from "@/lib/auth/access";
import { type RawParams, readParam } from "@/lib/lists/params";
import { listSuppliers } from "@/lib/suppliers/data";

export const metadata: Metadata = { title: "Tedarikçiler" };

const results: Record<string, string> = {
  eklendi: "Tedarikçi eklendi. Artık sipariş verirken seçebilirsiniz.",
  kaydedildi: "Tedarikçi bilgileri kaydedildi.",
  silindi: "Tedarikçi silindi.",
};

export default async function SuppliersPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  const { token } = await requireAdmin();
  const result = readParam(await searchParams, "sonuc");
  const suppliers = await listSuppliers(token);
  return (
    <div className="page-stack">
      <PageHeading
        title="Tedarikçiler"
        description="Mal aldığınız firmalar ve iletişim bilgileri."
      >
        <Link href="/tedarikciler/yeni" className="button button-primary">
          Tedarikçi ekle
        </Link>
      </PageHeading>
      {Object.hasOwn(results, result) && (
        <Notice id="tedarikci-sonuc" ok focusKey={result}>
          {results[result]}
        </Notice>
      )}
      <Card>
        {suppliers.length === 0 ? (
          <EmptyState
            icon="truck"
            title="Henüz tedarikçi yok"
            description="Mal aldığınız firmayı ekleyin; siparişlerinizi ona göre takip edin."
          />
        ) : (
          <ul className="row-list">
            {suppliers.map((supplier) => (
              <li key={supplier.id}>
                <span className="tile area-tedarik">
                  <span className="icon">
                    {[...supplier.name][0].toLocaleUpperCase("tr")}
                  </span>
                </span>
                <div className="row-main">
                  <strong>{supplier.name}</strong>
                  <span className="muted">
                    {[supplier.contact, supplier.phone, supplier.email]
                      .filter(Boolean)
                      .join(" · ") || "İletişim bilgisi yok"}
                  </span>
                  <span className="muted">
                    {supplier.products} ürün
                    {supplier.openOrders > 0 &&
                      ` · ${supplier.openOrders} sipariş yolda`}
                  </span>
                </div>
                <div className="row-actions">
                  <Link
                    href={`/siparisler/yeni?tedarikci=${supplier.id}`}
                    prefetch={false}
                    className="button button-secondary"
                    aria-label={`${supplier.name} için sipariş hazırla`}
                  >
                    Sipariş ver
                  </Link>
                  <Link
                    href={`/tedarikciler/${supplier.id}`}
                    prefetch={false}
                    className="button button-secondary"
                    aria-label={`${supplier.name} tedarikçisini düzenle`}
                  >
                    Düzenle
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
