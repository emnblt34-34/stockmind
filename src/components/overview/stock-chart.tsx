import { axisTicks, formatShortDay } from "@/lib/dashboard/view";
import { formatDay } from "@/lib/lists/params";
import { adet } from "@/lib/movements/input";

/** Stock at the end of each day, with the minimum as a dashed line. */
export function StockChart({
  days,
  minimum,
}: {
  days: { day: string; stock: number }[];
  minimum: number;
}) {
  const highest = Math.max(minimum, ...days.map((day) => day.stock));
  const lowest = Math.min(...days.map((day) => day.stock));
  const ticks = axisTicks(highest);
  const top = ticks[ticks.length - 1];
  return (
    <div className="chart-body">
      <p>
        Son {days.length} günde stok en az {adet(lowest)}, en çok{" "}
        {adet(Math.max(...days.map((day) => day.stock)))} oldu.
      </p>
      {highest > 0 && (
        <>
          <ul className="chart-legend">
            <li>
              <span className="chart-key chart-stock" />
              Gün sonu stoğu
            </li>
            <li>
              <span className="chart-key chart-minimum-key" />
              Minimum stok: <strong>{adet(minimum)}</strong>
            </li>
          </ul>
          <div className="chart" aria-hidden="true">
            <div className="chart-axis">
              {ticks.map((tick) => (
                <span key={tick} style={{ bottom: `${(tick / top) * 100}%` }}>
                  {tick.toLocaleString("tr-TR")}
                </span>
              ))}
            </div>
            <div className="chart-plot">
              {ticks.map((tick) => (
                <span
                  key={tick}
                  className="chart-line"
                  style={{ bottom: `${(tick / top) * 100}%` }}
                />
              ))}
              {days.map((day, index) => (
                <div key={day.day} className="chart-day">
                  <span
                    className="chart-bar chart-wide chart-stock"
                    style={{ height: `${(day.stock / top) * 100}%` }}
                    data-empty={day.stock === 0 || undefined}
                  />
                  {(days.length - 1 - index) % 7 === 0 && (
                    <span className="chart-label">
                      {formatShortDay(day.day)}
                    </span>
                  )}
                  <span
                    className={`chart-tip ${index < days.length / 2 ? "left-0" : "right-0"}`}
                  >
                    <span>{formatDay(day.day)}</span>
                    <strong>{adet(day.stock)}</strong>
                  </span>
                </div>
              ))}
              <span
                className="chart-line chart-minimum"
                style={{ bottom: `${(minimum / top) * 100}%` }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
