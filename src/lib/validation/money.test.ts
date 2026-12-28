import { describe, expect, it } from "vitest";
import { formatMoney, parsePrice, priceText } from "./money";
import { parseEmail, parseOptionalText, parsePhone } from "./text";

describe("parsePrice", () => {
  it.each([
    ["", null],
    ["  ", null],
    [undefined, null],
    ["0", 0],
    ["149,90", 14_990],
    ["149,9", 14_990],
    [" 12 ", 1_200],
    // 0.29 * 100 is 28.999999999999996 with floating-point numbers.
    ["0,29", 29],
    ["21474836,47", 2_147_483_647],
  ])("reads %j as %j", (text, value) => {
    expect(parsePrice(text)).toEqual({ ok: true, value });
  });
  it.each([
    "1.000",
    "149.90",
    "-5",
    "12,345",
    "₺5",
    ",5",
    "5,",
    "1e3",
    "21474836,48",
  ])("refuses %j", (text) => {
    expect(parsePrice(text).ok).toBe(false);
  });
  it("returns to the text of the form", () => {
    for (const value of [0, 5, 29, 14_990, 2_147_483_647])
      expect(parsePrice(priceText(value))).toEqual({ ok: true, value });
    expect(priceText(null)).toBe("");
    expect(formatMoney(1_234_567)).toBe("₺12.345,67");
  });
});

describe("optional text", () => {
  it("stores nothing typed as null and cleans the rest", () => {
    expect(parseOptionalText("  ", "Not", 5)).toEqual({
      ok: true,
      value: null,
    });
    expect(parseOptionalText(" a   b ", "Not", 5)).toEqual({
      ok: true,
      value: "a b",
    });
    expect(parseOptionalText("abcdef", "Not", 5).ok).toBe(false);
    expect(parseOptionalText("a\u200bb", "Not", 5).ok).toBe(false);
  });
  it("checks phone and e-mail only when written", () => {
    expect(parsePhone("").ok).toBe(true);
    expect(parsePhone("+90 (212) 555-10-10").ok).toBe(true);
    expect(parsePhone("telefon yok").ok).toBe(false);
    expect(parseEmail("").ok).toBe(true);
    expect(parseEmail("a@b.co").ok).toBe(true);
    expect(parseEmail("a@b").ok).toBe(false);
  });
});
