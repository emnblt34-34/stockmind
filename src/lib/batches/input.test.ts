import { describe, expect, it } from "vitest";
import {
  MAX_LINES,
  parseCountLines,
  parseOrderLines,
  parseQuantityLines,
} from "./input";

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe("lines from the browser", () => {
  it.each([
    null,
    undefined,
    "[]",
    {},
    [],
    [null],
    [{}],
    [{ productId: 5, quantity: "1" }],
    [{ productId: "x' or 1=1", quantity: "1" }],
  ])("refuses the shape %j", (input) => {
    expect(parseQuantityLines(input).ok).toBe(false);
  });
  it("refuses the same product twice, also in another letter case", () => {
    const a = "abcdef00-0000-4000-8000-000000000001";
    expect(
      parseQuantityLines([
        { productId: a, quantity: "1" },
        { productId: a.toUpperCase(), quantity: "2" },
      ]).ok,
    ).toBe(false);
  });
  it("limits the number of lines", () => {
    const lines = Array.from({ length: MAX_LINES + 1 }, (_, n) => ({
      productId: id(n),
      quantity: "1",
    }));
    expect(parseQuantityLines(lines).ok).toBe(false);
    expect(parseQuantityLines(lines.slice(1)).ok).toBe(true);
  });
  it("names the wrong row and keeps nothing else", () => {
    const result = parseQuantityLines([
      { productId: id(1), quantity: "3" },
      { productId: id(2), quantity: "0" },
    ]);
    expect(result).toMatchObject({ ok: false });
    expect(!result.ok && Object.keys(result.lineErrors)).toEqual([id(2)]);
  });
  it("drops fields that were not asked for", () => {
    expect(
      parseQuantityLines([
        { productId: id(1), quantity: "3", type: "opening" },
      ]),
    ).toEqual({ ok: true, lines: [{ productId: id(1), quantity: 3 }] });
  });
  it("reads an order price in kuruş, which may be missing", () => {
    expect(
      parseOrderLines([
        { productId: id(1), quantity: "3", unitPrice: "10,50" },
        { productId: id(2), quantity: "1", unitPrice: "" },
      ]),
    ).toEqual({
      ok: true,
      lines: [
        { productId: id(1), quantity: 3, unitPrice: 1050 },
        { productId: id(2), quantity: 1, unitPrice: null },
      ],
    });
  });
  it("accepts a count of 0 but not a missing or broken expected stock", () => {
    expect(
      parseCountLines([{ productId: id(1), expected: 4, counted: "0" }]),
    ).toEqual({
      ok: true,
      lines: [{ productId: id(1), expected: 4, counted: 0 }],
    });
    for (const expected of [undefined, "4", 1.5, -1, Number.NaN])
      expect(
        parseCountLines([{ productId: id(1), expected, counted: "0" }]).ok,
      ).toBe(false);
  });
});
