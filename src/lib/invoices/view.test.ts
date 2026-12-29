import { describe, expect, it } from "vitest";
import { invoiceTotal, lineTotal, parseInvoiceLine } from "./view";

describe("invoice totals", () => {
  it("adds VAT per line, in whole kuruş", () => {
    // 3 x 149,90 = 449,70; 20 % = 89,94. 1 x 0,05 at 10 % = 0,005 -> 0,01.
    expect(lineTotal(3, 14990, 20)).toEqual({ net: 44970, vat: 8994 });
    expect(lineTotal(1, 5, 10)).toEqual({ net: 5, vat: 1 });
    expect(
      invoiceTotal([
        { quantity: 3, unitPrice: 14990, vatRate: 20 },
        { quantity: 1, unitPrice: 5, vatRate: 10 },
      ]),
    ).toEqual({ net: 44975, vat: 8995, gross: 53970 });
    expect(invoiceTotal([])).toEqual({ net: 0, vat: 0, gross: 0 });
  });
  it("reads a typed line", () => {
    expect(
      parseInvoiceLine({ quantity: "2", unitPrice: "10,5", vatRate: "20" }),
    ).toEqual({ quantity: 2, unitPrice: 1050, vatRate: 20 });
  });
  it.each([
    [{ quantity: "0", unitPrice: "1", vatRate: "20" }, /./],
    [{ quantity: "1", unitPrice: "", vatRate: "20" }, /Birim fiyatı yazın/],
    [{ quantity: "1", unitPrice: "1.5", vatRate: "20" }, /virgül/],
    [{ quantity: "1", unitPrice: "1", vatRate: "18" }, /KDV/],
    [{ quantity: "1", unitPrice: "1", vatRate: 20 }, /KDV/],
    [
      { quantity: "2147483647", unitPrice: "21000000", vatRate: "0" },
      /çok büyük/,
    ],
  ])("refuses %j", (line, message) => {
    expect(parseInvoiceLine(line)).toMatch(message);
  });
});
