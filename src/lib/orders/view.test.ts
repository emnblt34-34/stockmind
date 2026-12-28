import { describe, expect, it } from "vitest";
import { describeOrder, isLate, netOrder, type OrderFigures } from "./view";

const order = (change: Partial<OrderFigures>): OrderFigures => ({
  status: "ordered",
  quantity: 10,
  received: 0,
  expectedOn: "2026-12-28",
  ...change,
});

describe("orders", () => {
  it("is late only after the expected day, and only while it is open", () => {
    expect(isLate(order({}), "2026-12-28")).toBe(false);
    expect(isLate(order({}), "2026-12-29")).toBe(true);
    expect(isLate(order({ expectedOn: null }), "2027-01-01")).toBe(false);
    for (const status of ["draft", "received", "cancelled"] as const)
      expect(isLate(order({ status }), "2027-01-01")).toBe(false);
  });
  it.each([
    [order({}), "Yolda"],
    [order({ received: 4 }), "Kısmen geldi"],
    [order({ received: 4, expectedOn: "2026-12-01" }), "Gecikti"],
    [order({ status: "draft" }), "Taslak"],
    [order({ status: "received", received: 10 }), "Teslim alındı"],
    [order({ status: "cancelled" }), "İptal edildi"],
    [order({ status: "cancelled", received: 4 }), "Kalanı iptal"],
  ])("describes %j", (value, label) => {
    expect(describeOrder(value, "2026-12-28").label).toBe(label);
  });
  it("does not order again what is already on its way", () => {
    expect(netOrder(15, 0)).toBe(15);
    expect(netOrder(15, 10)).toBe(5);
    expect(netOrder(15, 40)).toBe(0);
  });
});
