import Link from "next/link";
import { MovementBadge } from "@/components/movements/movement-badge";
import type { RecentMovement } from "@/lib/dashboard/data";
import { movementSigns, signedAdet } from "@/lib/movements/input";

const time = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
export const formatTime = (value: Date) => time.format(value);

export function RecentMovements({
  movements,
}: {
  movements: RecentMovement[];
}) {
  return (
    <>
      <div className="section-heading">
        <h2>Son hareketler</h2>
        <Link
          href="/hareketler#hareket-gecmisi"
          prefetch={false}
          className="text-link"
        >
          Tüm geçmiş
        </Link>
        <p className="muted basis-full">
          Dönemden bağımsız olarak en yeni hareketler; bütün türler.
        </p>
      </div>
      {movements.length === 0 ? (
        <p className="chart-body muted">Henüz hareket yok.</p>
      ) : (
        <ul className="row-list">
          {movements.map((item) => (
            <li key={item.id}>
              <div className="row-main">
                <strong>{item.name}</strong>
                <span className="muted">
                  <span className="sku">{item.sku}</span> ·{" "}
                  <time dateTime={item.occurredAt}>
                    {formatTime(new Date(item.occurredAt))}
                  </time>
                </span>
              </div>
              <div className="row-actions">
                <MovementBadge type={item.type} />
                <strong
                  className={
                    movementSigns[item.type] > 0 ? "stock-in" : "stock-out"
                  }
                >
                  {signedAdet(item.type, item.quantity)}
                </strong>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
