import { describe, expect, it } from "vitest";
import { normalizeSku, parseProduct, parseWholeNumber } from "./input";

const valid = {
  name: "  Kablosuz   Mouse ",
  sku: " sm-1001 ",
  categoryId: "3f0c2a52-7f0e-4a53-9a39-0d6a1f4f7c11",
  minimumStock: "15",
  leadTimeDays: " 7 ",
  safetyDays: "0",
};

describe("normalizeSku", () => {
  it.each([
    ["sm-1001", "SM-1001"],
    ["\u00a0Sm-1001\t", "SM-1001"],
    ["mini.i_7", "MINI.I_7"],
    ["9", "9"],
    ["a".repeat(64), "A".repeat(64)],
  ])("turns %j into %j", (input, value) => {
    expect(normalizeSku(input)).toEqual({ ok: true, value });
  });
  it.each([
    null,
    "",
    "   ",
    "SM 1001",
    "-SM",
    "SM/1",
    "ışık",
    "İ-1",
    "ß1",
    "SM\u200b1",
    "a".repeat(65),
  ])("rejects %j", (input) => {
    expect(normalizeSku(input).ok).toBe(false);
  });
});

describe("parseWholeNumber", () => {
  it.each([
    ["0", 0],
    [" 007 ", 7],
    ["2147483647", 2_147_483_647],
  ])("reads %j as %j", (input, value) => {
    expect(parseWholeNumber(input)).toEqual({ ok: true, value });
  });
  it.each([
    null,
    5,
    "",
    " ",
    "-1",
    "-0",
    "+1",
    "1.5",
    "1,5",
    "1.000",
    "1e3",
    "0x10",
    "NaN",
    "Infinity",
    "٣",
    "2147483648",
    "9".repeat(400),
  ])("rejects %j", (input) => {
    expect(parseWholeNumber(input).ok).toBe(false);
  });
});

describe("parseProduct", () => {
  it("returns normalized values", () => {
    expect(parseProduct(valid)).toEqual({
      ok: true,
      product: {
        name: "Kablosuz Mouse",
        sku: "SM-1001",
        categoryId: valid.categoryId,
        minimumStock: 15,
        leadTimeDays: 7,
        safetyDays: 0,
      },
    });
  });
  it("reports every wrong field at once", () => {
    const result = parseProduct({
      name: " ",
      sku: "",
      categoryId: "x",
      minimumStock: "-5",
      leadTimeDays: "1.5",
      safetyDays: "",
    });
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(Object.keys(result.errors).sort()).toEqual([
        "categoryId",
        "leadTimeDays",
        "minimumStock",
        "name",
        "safetyDays",
        "sku",
      ]);
  });
  it("reports only the wrong field", () => {
    const result = parseProduct({ ...valid, name: "ş".repeat(201) });
    expect(result).toEqual({
      ok: false,
      errors: { name: "Ürün adı en fazla 200 karakter olabilir." },
    });
  });
});
