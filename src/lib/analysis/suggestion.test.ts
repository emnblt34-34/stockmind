import { describe, expect, it } from "vitest";
import {
  type AnalysisSource,
  addDays,
  analyze,
  byUrgency,
  firstFullDay,
  hasOutcome,
  type Outcome,
  outcomes,
  type StockFigures,
  suggest,
  trackedDays,
} from "./suggestion";

const today = "2026-12-28";
const example: StockFigures = {
  stock: 15,
  issued: 90,
  leadTimeDays: 7,
  safetyDays: 3,
  trackedDays: 30,
};
const calculated = (change: Partial<StockFigures>) => {
  const result = suggest({ ...example, ...change });
  if (result.status !== "hesaplandi") throw new Error(result.status);
  return result;
};

describe("suggest", () => {
  it("T16: 90 issues, stock 15, 7 + 3 days", () => {
    expect(suggest(example)).toEqual({
      status: "hesaplandi",
      average: 3,
      daysLeft: 5,
      targetDays: 10,
      needed: 30,
      order: 15,
    });
  });
  it("T26: enough stock never gives a negative order", () => {
    expect(calculated({ stock: 40 })).toMatchObject({ daysLeft: 13, order: 0 });
    expect(calculated({ stock: 30 }).order).toBe(0);
    expect(calculated({ stock: 29 }).order).toBe(1);
  });
  it("rounds an order up, but not because of a rounded average", () => {
    // 100 × 10 / 30 = 33.33; minus 15 = 18.33
    expect(calculated({ issued: 100 }).order).toBe(19);
    // Exactly 31 items, which Math.ceil((62 / 30) * 15) turns into 32.
    expect(Math.ceil((62 / 30) * 15)).toBe(32);
    expect(
      calculated({ issued: 62, stock: 0, leadTimeDays: 15, safetyDays: 0 })
        .order,
    ).toBe(31);
    // Exactly 30 days, which 23 / (23 / 30) turns into 29.99….
    expect(Math.floor(23 / (23 / 30))).toBe(29);
    expect(calculated({ issued: 23, stock: 23 }).daysLeft).toBe(30);
  });
  it("T17: 29 tracked days are not enough, 30 are", () => {
    expect(suggest({ ...example, trackedDays: 29 })).toEqual({
      status: "veri-yok",
    });
    expect(suggest({ ...example, trackedDays: 30 }).status).toBe("hesaplandi");
    // Short history goes first: nothing is known about the days before it.
    expect(suggest({ ...example, issued: 0, trackedDays: 0 }).status).toBe(
      "veri-yok",
    );
  });
  it("T18: no issues give no numbers at all", () => {
    for (const stock of [0, 15])
      expect(suggest({ ...example, stock, issued: 0 })).toEqual({
        status: "cikis-yok",
      });
  });
  it("handles stock 0, target 0 and the largest values", () => {
    expect(calculated({ stock: 0 })).toMatchObject({ daysLeft: 0, order: 30 });
    expect(calculated({ leadTimeDays: 0, safetyDays: 0 })).toMatchObject({
      targetDays: 0,
      order: 0,
    });
    const max = 2_147_483_647;
    const largest = calculated({
      stock: 0,
      issued: max,
      leadTimeDays: max,
      safetyDays: max,
    });
    expect(Number.isFinite(largest.order)).toBe(true);
    expect(calculated({ stock: max, issued: 1 }).daysLeft).toBe(max * 30);
  });
});

describe("tracked days", () => {
  it("leaves out the day on which tracking began", () => {
    // 28 November is the first of the 30 completed days before 28 December.
    expect(trackedDays("2026-11-28T00:00:00.000000", today)).toBe(30);
    expect(trackedDays("2026-11-27T23:59:59.999999", today)).toBe(30);
    expect(trackedDays("2026-11-27T00:00:00.000001", today)).toBe(30);
    expect(trackedDays("2026-11-28T00:00:00.000001", today)).toBe(29);
    expect(trackedDays("2026-11-28T10:30:00.000000", today)).toBe(29);
    expect(trackedDays("2026-11-27T00:00:00.000000", today)).toBe(31);
  });
  it("is zero for a product added yesterday or today", () => {
    expect(trackedDays("2026-12-27T09:00:00.000000", today)).toBe(0);
    expect(trackedDays("2026-12-28T09:00:00.000000", today)).toBe(0);
    expect(trackedDays("2026-12-28T00:00:00.000000", today)).toBe(0);
    expect(trackedDays("2026-12-27T00:00:00.000000", today)).toBe(1);
  });
  it("counts over the end of a month and a year", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(firstFullDay("2026-12-31T12:00:00.000000")).toBe("2027-01-01");
  });
});

const product = (sku: string, change: Partial<AnalysisSource> = {}) =>
  analyze(
    {
      ...example,
      id: sku,
      name: sku,
      sku,
      minimumStock: 0,
      critical: false,
      trackingStart: "2026-01-01T00:00:00.000000",
      ...change,
    },
    today,
  );

describe("results and order", () => {
  const products = [
    product("yeterli", { stock: 40 }),
    product("kisa", { trackingStart: "2026-12-20T00:00:00.000000" }),
    product("cikissiz", { issued: 0 }),
    product("oneri"),
    product("oneri-acil", { stock: 6 }),
    product("kritik-kisa", {
      critical: true,
      trackingStart: "2026-12-20T00:00:00.000000",
    }),
    product("kritik", { critical: true }),
    product("bitti", { stock: 0, critical: true, issued: 0 }),
  ];
  it("sorts by urgency and keeps the order of equal products", () => {
    expect(byUrgency(products).map(({ sku }) => sku)).toEqual([
      "bitti",
      "kritik",
      "kritik-kisa",
      "oneri-acil",
      "oneri",
      "yeterli",
      "kisa",
      "cikissiz",
    ]);
  });
  it("gives every product one result; critical is separate", () => {
    const all = Object.keys(outcomes) as Outcome[];
    for (const item of products)
      expect(
        all.filter((name) => name !== "kritik" && hasOutcome(item, name)),
      ).toHaveLength(1);
    const skus = (name: Outcome) =>
      products.filter((item) => hasOutcome(item, name)).map(({ sku }) => sku);
    expect(skus("siparis")).toEqual(["oneri", "oneri-acil", "kritik"]);
    expect(skus("kritik")).toEqual(["kritik-kisa", "kritik", "bitti"]);
    expect(skus("yeterli")).toEqual(["yeterli"]);
    expect(skus("cikis-yok")).toEqual(["cikissiz", "bitti"]);
    expect(skus("veri-yok")).toEqual(["kisa", "kritik-kisa"]);
  });
});
