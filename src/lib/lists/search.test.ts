import { describe, expect, it } from "vitest";
import { findByCode, findByText, searchText } from "./search";

const items = [
  { name: "Işıklı Fare", sku: "SM-1", barcode: "8690000000012" },
  { name: "İğne", sku: "SM-10", barcode: null },
];

describe("finding a product in the browser", () => {
  it("ignores letter case and Turkish marks like the database does", () => {
    expect(searchText("IŞIK İĞNE ÇÖĞÜŞ âîû")).toBe("isik igne cogus aiu");
    expect(findByText(items, "ISIK").map((item) => item.sku)).toEqual(["SM-1"]);
    expect(findByText(items, "igne").map((item) => item.sku)).toEqual([
      "SM-10",
    ]);
    expect(findByText(items, "  ")).toEqual([]);
  });
  it("takes a code only when it is complete", () => {
    expect(findByCode(items, " sm-1 ")?.name).toBe("Işıklı Fare");
    expect(findByCode(items, "869 0000000012")?.name).toBe("Işıklı Fare");
    expect(findByCode(items, "869")).toBeUndefined();
    expect(findByCode(items, "")).toBeUndefined();
  });
});
