import { MovementBadge } from "@/components/movements/movement-badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { MovementRow } from "@/lib/movements/data";
import { adet, movementSigns, signedAdet } from "@/lib/movements/input";

const timeZone = "Europe/Istanbul";
const day = new Intl.DateTimeFormat("tr-TR", {
  timeZone,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const clock = new Intl.DateTimeFormat("tr-TR", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
});

/** Read only on purpose: a wrong entry is corrected by a new movement. */
export function MovementHistory({
  movements,
  total,
}: {
  movements: MovementRow[];
  total: number;
}) {
  return (
    <Card>
      <div className="section-heading">
        <h2 id="hareket-gecmisi">Hareket geçmişi</h2>
        <span className="muted">
          {total > movements.length
            ? `Toplam ${total.toLocaleString("tr-TR")} hareketin en yeni ${movements.length} kaydı`
            : `${total} hareket`}
        </span>
        <p className="muted basis-full">
          Kayıtlar değiştirilemez ve silinemez. Yanlış bir kaydı, gerekçesini
          yazarak yeni bir düzeltme hareketiyle giderin.
        </p>
      </div>
      {movements.length === 0 ? (
        <EmptyState
          icon="arrows"
          title="Henüz hareket yok"
          description="Kaydettiğiniz ilk stok hareketi burada görünür."
        />
      ) : (
        <table className="data-table" aria-labelledby="hareket-gecmisi">
          <thead>
            <tr>
              <th scope="col">Tarih ve saat</th>
              <th scope="col">Ürün</th>
              <th scope="col">Hareket türü</th>
              <th scope="col" className="number">
                Miktar ve stok
              </th>
              <th scope="col">Açıklama</th>
              <th scope="col">İşlemi yapan</th>
            </tr>
          </thead>
          <tbody>
            {movements.map((item) => {
              const sign = movementSigns[item.type];
              const before = item.stockAfter - sign * item.quantity;
              return (
                <tr key={item.id}>
                  <td data-label="Tarih ve saat">
                    <time dateTime={item.occurredAt.toISOString()}>
                      <span className="whitespace-nowrap">
                        {day.format(item.occurredAt)}
                      </span>{" "}
                      {clock.format(item.occurredAt)}
                    </time>
                  </td>
                  <th scope="row" className="min-w-28">
                    {item.productName}{" "}
                    <span className="sku muted block">{item.sku}</span>
                  </th>
                  <td data-label="Hareket türü">
                    <MovementBadge type={item.type} />
                  </td>
                  <td data-label="Miktar ve stok" className="number">
                    <div>
                      <span className={sign > 0 ? "stock-in" : "stock-out"}>
                        {signedAdet(item.type, item.quantity)}
                      </span>{" "}
                      <span className="muted block">
                        {before.toLocaleString("tr-TR")} →{" "}
                        {adet(item.stockAfter)}
                      </span>
                    </div>
                  </td>
                  <td data-label="Açıklama">{item.reason ?? "—"}</td>
                  <td data-label="İşlemi yapan">
                    {item.actor ?? "Bilinmiyor"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Card>
  );
}
