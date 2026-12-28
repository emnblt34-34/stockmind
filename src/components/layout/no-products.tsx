import Link from "next/link";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export function NoProducts() {
  return (
    <Card>
      <EmptyState
        title="Önce bir ürün ekleyin"
        description="Bu sayfa etkin ürünlerle çalışır. Tek tek ekleyebilir veya Excel listenizi yapıştırabilirsiniz."
      >
        <div className="form-actions">
          <Link href="/urunler/yeni" className="button button-primary">
            Yeni ürün ekle
          </Link>
          <Link href="/urunler/ice-aktar" className="button button-secondary">
            Excel'den ekle
          </Link>
        </div>
      </EmptyState>
    </Card>
  );
}
