import { describe, expect, it } from "vitest";
import {
  classify,
  idleProducts,
  summarize,
  type ValuedProduct,
} from "./valuation";

const product = (change: Partial<ValuedProduct>): ValuedProduct => ({
  id: change.sku ?? "x",
  name: "Ürün",
  sku: "X",
  category: "K",
  stock: 0,
  purchasePrice: 100,
  salePrice: null,
  issued: 0,
  lastIssue: null,
  trackedDays: 90,
  ...change,
});

describe("valuation", () => {
  it("puts a product in the class where its share begins", () => {
    // 80, 15 and 5 per cent of the cost of all issues.
    const result = classify([
      product({ sku: "small", issued: 5 }),
      product({ sku: "large", issued: 80 }),
      product({ sku: "middle", issued: 15 }),
      product({ sku: "unpriced", issued: 500, purchasePrice: null }),
      product({ sku: "still", issued: 0 }),
    ]);
    expect(result.map(({ product, abc }) => [product.sku, abc])).toEqual([
      ["large", "A"],
      ["middle", "B"],
      ["small", "C"],
    ]);
    expect(classify([])).toEqual([]);
    // One product is everything there is, so it matters most.
    expect(classify([product({ issued: 1 })])[0].abc).toBe("A");
  });
  it("adds up the cost and says how many prices are missing", () => {
    const result = summarize([
      product({
        category: "A",
        stock: 3,
        purchasePrice: 1050,
        salePrice: 2000,
      }),
      product({ category: "B", stock: 2, purchasePrice: 5000 }),
      product({ category: "A", stock: 7, purchasePrice: null, salePrice: 900 }),
    ]);
    expect(result).toEqual({
      cost: 13_150,
      margin: 2_850,
      unpriced: 1,
      categories: [
        { name: "B", products: 1, stock: 2, value: 10_000 },
        { name: "A", products: 2, stock: 10, value: 3_150 },
      ],
    });
  });
  it("calls stock idle only after it was watched long enough", () => {
    const idle = (change: Partial<ValuedProduct>) =>
      idleProducts([product({ stock: 1, ...change })], "2026-11-28").length;
    expect(idle({})).toBe(1);
    expect(idle({ lastIssue: "2026-11-27" })).toBe(1);
    expect(idle({ lastIssue: "2026-11-28" })).toBe(0);
    expect(idle({ trackedDays: 29 })).toBe(0);
    expect(idle({ stock: 0 })).toBe(0);
  });
});
