import { type RawParams, readParam } from "../lists/params";
import { adet } from "../movements/input";

/** Choices of the panel, in days; today is the last day of each. */
export const periods = [7, 30] as const;
export type Period = (typeof periods)[number];

/** The page always names its period, so an unknown value means the first one. */
export function parsePeriod(raw: RawParams): Period {
  const text = readParam(raw, "donem");
  return periods.find((days) => String(days) === text) ?? periods[0];
}

/** `day` is a calendar day in Türkiye, written as YYYY-MM-DD. */
export type DayTotal = { day: string; in: number; out: number };

/** Round axis values from 0 up to at least `max`; never a part of an item. */
export function axisTicks(max: number) {
  const rough = Math.max(1, max) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(
    1,
    ([1, 2, 5, 10].find((factor) => factor * power >= rough) ?? 10) * power,
  );
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}

// The day is already fixed, so no time zone may move it.
const shortDay = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
/** "2026-12-15" becomes "15 Ara". */
export const formatShortDay = (day: string) =>
  shortDay.format(new Date(`${day}T00:00:00Z`));

/** The chart in words, for everyone who cannot or does not want to read it. */
export function describePeriod(days: DayTotal[]) {
  const total = (type: "in" | "out") =>
    days.reduce((sum, day) => sum + day[type], 0);
  const received = total("in");
  const issued = total("out");
  if (!received && !issued) return "Bu dönemde stok girişi veya çıkışı yok.";
  if (!issued)
    return `Bu dönemde ${adet(received)} giriş var; stok çıkışı yok.`;
  const busiest = days.reduce((best, day) => (day.out > best.out ? day : best));
  const peak = `En çok çıkış ${formatShortDay(busiest.day)} günü: ${adet(busiest.out)}.`;
  return received
    ? `Bu dönemde ${adet(received)} giriş, ${adet(issued)} çıkış var. ${peak}`
    : `Bu dönemde ${adet(issued)} çıkış var; stok girişi yok. ${peak}`;
}
