import { describe, expect, it } from "vitest";
import { axisTicks, describePeriod, formatShortDay, parsePeriod } from "./view";

describe("dashboard period", () => {
  it.each([
    [undefined, 7],
    ["7", 7],
    ["30", 30],
    ["31", 7],
    ["-30", 7],
    ["30 gün", 7],
  ])("reads %j as %j days", (donem, days) => {
    expect(parsePeriod({ donem })).toBe(days);
  });
  it("writes the day without moving it", () => {
    expect(formatShortDay("2026-12-15")).toBe("15 Ara");
    expect(formatShortDay("2027-01-01")).toBe("1 Oca");
  });
});

describe("axis", () => {
  it.each([
    [0, [0, 1]],
    [1, [0, 1]],
    [3, [0, 1, 2, 3]],
    [7, [0, 2, 4, 6, 8]],
    [20, [0, 5, 10, 15, 20]],
    [21, [0, 10, 20, 30]],
    [160, [0, 50, 100, 150, 200]],
    [2_147_483_647, [0, 1_000_000_000, 2_000_000_000, 3_000_000_000]],
  ])("covers %j with whole round values", (max, ticks) => {
    expect(axisTicks(max)).toEqual(ticks);
  });
  it("always reaches the highest bar with few lines", () => {
    for (let max = 0; max < 3000; max++) {
      const ticks = axisTicks(max);
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(max);
      expect(ticks.length).toBeLessThanOrEqual(5);
      expect(ticks.every(Number.isInteger)).toBe(true);
    }
  });
});

describe("chart in words", () => {
  const days = (...values: [number, number][]) =>
    values.map(([received, issued], index) => ({
      day: `2026-12-1${index}`,
      in: received,
      out: issued,
    }));
  it.each([
    [days([0, 0], [0, 0]), "Bu dönemde stok girişi veya çıkışı yok."],
    [days([1200, 0]), "Bu dönemde 1.200 adet giriş var; stok çıkışı yok."],
    [
      days([0, 3], [0, 5]),
      "Bu dönemde 8 adet çıkış var; stok girişi yok. En çok çıkış 11 Ara günü: 5 adet.",
    ],
    [
      days([20, 7], [0, 2]),
      "Bu dönemde 20 adet giriş, 9 adet çıkış var. En çok çıkış 10 Ara günü: 7 adet.",
    ],
  ])("describes %j", (input, text) => {
    expect(describePeriod(input)).toBe(text);
  });
});
