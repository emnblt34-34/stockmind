import {
  axisTicks,
  type DayTotal,
  describePeriod,
  formatShortDay,
} from "@/lib/dashboard/view";
import { formatDay } from "@/lib/lists/params";
import { adet, movementTypes } from "@/lib/movements/input";

const series = ["in", "out"] as const;
const axis = new Intl.NumberFormat("tr-TR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/**
 * Daily receipts and issues as plain HTML bars. Colour is never the only sign:
 * the receipt is always the left bar, and the table below has every number.
 */
export function MovementChart({ days }: { days: DayTotal[] }) {
  const ticks = axisTicks(
    Math.max(...days.flatMap((day) => [day.in, day.out])),
  );
  const top = ticks[ticks.length - 1];
  const totals = {
    in: days.reduce((sum, day) => sum + day.in, 0),
    out: days.reduce((sum, day) => sum + day.out, 0),
  };
  // A label per week keeps a month readable; the last one is always today.
  const labelEvery = days.length > 7 ? 7 : 1;
  return (
    <div className="chart-body">
      <p>{describePeriod(days)}</p>
      <ul className="chart-legend">
        {series.map((type) => (
          <li key={type}>
            <span className={`chart-key chart-${type}`} />
            {movementTypes[type]}: <strong>{adet(totals[type])}</strong>
          </li>
        ))}
      </ul>
      {totals.in + totals.out > 0 && (
        <div className="chart" aria-hidden="true">
          <div className="chart-axis">
            {ticks.map((tick) => (
              <span key={tick} style={{ bottom: `${(tick / top) * 100}%` }}>
                {tick < 10_000
                  ? tick.toLocaleString("tr-TR")
                  : axis.format(tick)}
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
                {series.map((type) => (
                  <span
                    key={type}
                    className={`chart-bar chart-${type}`}
                    style={{ height: `${(day[type] / top) * 100}%` }}
                    data-empty={day[type] === 0 || undefined}
                  />
                ))}
                {(days.length - 1 - index) % labelEvery === 0 && (
                  <span className="chart-label">{formatShortDay(day.day)}</span>
                )}
                <span
                  className={`chart-tip ${index < days.length / 2 ? "left-0" : "right-0"}`}
                >
                  <span>{formatDay(day.day)}</span>
                  {series.map((type) => (
                    <span key={type}>
                      <span className={`chart-key chart-${type}`} />
                      <strong>{adet(day[type])}</strong>{" "}
                      {type === "in" ? "giriş" : "çıkış"}
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      <details className="chart-details">
        <summary>Günlük tablo</summary>
        <table className="small-table" aria-label="Günlük giriş ve çıkış">
          <thead>
            <tr>
              <th scope="col" className="day-cell day-name day-column">
                Gün
              </th>
              <th scope="col" className="day-cell day-column">
                Giriş (adet)
              </th>
              <th scope="col" className="day-cell day-column">
                Çıkış (adet)
              </th>
            </tr>
          </thead>
          <tbody>
            {days.toReversed().map((day) => (
              <tr key={day.day}>
                <th scope="row" className="day-cell day-name">
                  {formatDay(day.day)}
                </th>
                {series.map((type) => (
                  <td key={type} className="day-cell">
                    {day[type].toLocaleString("tr-TR")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot className="day-total">
            <tr>
              <th scope="row" className="day-cell day-name">
                Toplam
              </th>
              {series.map((type) => (
                <td key={type} className="day-cell">
                  {totals[type].toLocaleString("tr-TR")}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </details>
    </div>
  );
}
