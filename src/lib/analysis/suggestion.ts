/** Completed days that are looked at, and the divisor of every average. */
export const WINDOW_DAYS = 30;

const DAY = 86_400_000;
const toTime = (day: string) => Date.parse(`${day}T00:00:00Z`);

/** Calendar arithmetic on a YYYY-MM-DD day; no time zone is involved. */
export const addDays = (day: string, count: number) =>
  new Date(toTime(day) + count * DAY).toISOString().slice(0, 10);

/**
 * The first day that was tracked from 00:00 to its end. `trackingStart` is the
 * Türkiye time YYYY-MM-DDTHH:MM:SS.ffffff. A day on which tracking began later
 * than 00:00 is incomplete, so counting begins with the next one.
 */
export function firstFullDay(trackingStart: string) {
  const [day, time] = trackingStart.split("T");
  return /[1-9]/.test(time) ? addDays(day, 1) : day;
}

/** Completed days tracked from start to end. Today is never one of them. */
export const trackedDays = (trackingStart: string, today: string) =>
  Math.max(0, (toTime(today) - toTime(firstFullDay(trackingStart))) / DAY);

export type StockFigures = {
  stock: number;
  /** Sum of the normal issues (`out` only) in the window. */
  issued: number;
  leadTimeDays: number;
  safetyDays: number;
  trackedDays: number;
};

export type Suggestion =
  | { status: "veri-yok" }
  | { status: "cikis-yok" }
  | {
      status: "hesaplandi";
      /** Items per day. */
      average: number;
      /** Whole days the stock lasts, rounded down. */
      daysLeft: number;
      targetDays: number;
      /** Items needed for the target days, before rounding. */
      needed: number;
      order: number;
    };

/**
 * Assumes that the past average goes on. It is not a forecast or an order.
 *
 * Quantities and days are whole numbers, so dividing by 30 comes last. With a
 * rounded average, 62 issues and 15 days would give 32 items instead of 31.
 */
export function suggest(figures: StockFigures): Suggestion {
  const { stock, issued, leadTimeDays, safetyDays } = figures;
  if (figures.trackedDays < WINDOW_DAYS) return { status: "veri-yok" };
  if (issued === 0) return { status: "cikis-yok" };
  const targetDays = leadTimeDays + safetyDays;
  return {
    status: "hesaplandi",
    average: issued / WINDOW_DAYS,
    daysLeft: Math.floor((stock * WINDOW_DAYS) / issued),
    targetDays,
    needed: (issued * targetDays) / WINDOW_DAYS,
    order: Math.max(
      0,
      Math.ceil((issued * targetDays - stock * WINDOW_DAYS) / WINDOW_DAYS),
    ),
  };
}

export type AnalysisSource = Omit<StockFigures, "trackedDays"> & {
  id: string;
  name: string;
  sku: string;
  minimumStock: number;
  /** Decided by the shared rule of the product list, not here. */
  critical: boolean;
  trackingStart: string;
};
export type AnalyzedProduct = AnalysisSource & {
  trackedDays: number;
  suggestion: Suggestion;
};

export const analyze = (
  product: AnalysisSource,
  today: string,
): AnalyzedProduct => {
  const days = trackedDays(product.trackingStart, today);
  return {
    ...product,
    trackedDays: days,
    suggestion: suggest({ ...product, trackedDays: days }),
  };
};

export const orderOf = ({ suggestion }: AnalyzedProduct) =>
  suggestion.status === "hesaplandi" ? suggestion.order : 0;

/** Every product has exactly one of these results, except "kritik". */
export const outcomes = {
  siparis: "Sipariş önerilen",
  kritik: "Kritik stok (minimum veya altı)",
  yeterli: "Sipariş önerilmeyen",
  "cikis-yok": "Bu dönemde çıkış yok",
  "veri-yok": "Yeterli veri yok",
};
export type Outcome = keyof typeof outcomes;

export function outcomeOf(
  product: AnalyzedProduct,
): Exclude<Outcome, "kritik"> {
  const { status } = product.suggestion;
  if (status !== "hesaplandi") return status;
  return orderOf(product) > 0 ? "siparis" : "yeterli";
}

/** Critical stock is about the minimum only, so it can go with any result. */
export const hasOutcome = (product: AnalyzedProduct, outcome: Outcome) =>
  outcome === "kritik" ? product.critical : outcome === outcomeOf(product);

const urgency = (product: AnalyzedProduct) =>
  product.stock === 0 ? 0 : product.critical ? 1 : orderOf(product) > 0 ? 2 : 3;
const daysLeft = ({ suggestion }: AnalyzedProduct) =>
  suggestion.status === "hesaplandi"
    ? suggestion.daysLeft
    : Number.POSITIVE_INFINITY;

/**
 * Out of stock, critical, order suggested, the rest; then the shortest supply.
 * Equal products keep the order they came in, which is by name and id.
 */
export const byUrgency = (products: AnalyzedProduct[]) =>
  products.toSorted((a, b) => {
    const [left, right] = [daysLeft(a), daysLeft(b)];
    // Infinity minus Infinity is not a number.
    return urgency(a) - urgency(b) || (left === right ? 0 : left - right);
  });

/** The products with that result, or all of them, in the order of the list. */
export const selectAnalysis = (
  products: AnalyzedProduct[],
  outcome: Outcome | null,
) =>
  byUrgency(
    outcome ? products.filter((item) => hasOutcome(item, outcome)) : products,
  );
