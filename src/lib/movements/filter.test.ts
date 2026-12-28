import { describe, expect, it } from "vitest";
import { parseMovementFilter } from "./filter";

const products = [
  {
    id: "3f0c2a52-7f0e-4a53-9a39-0d6a1f4f7c11",
    name: "Mouse",
    sku: "SM-1",
  },
];
const parse = (raw: Record<string, string>) =>
  parseMovementFilter(raw, products);

describe("parseMovementFilter", () => {
  it("reads every filter and describes it", () => {
    const parsed = parse({
      gecmisUrun: products[0].id,
      tur: "adjustment_out",
      ilk: "2026-12-01",
      son: "2026-12-15",
    });
    expect(parsed.filter).toEqual({
      productId: products[0].id,
      type: "adjustment_out",
      firstDay: "2026-12-01",
      lastDay: "2026-12-15",
    });
    expect(parsed.errors).toEqual({});
    expect(parsed.active).toEqual([
      "Ürün: Mouse (SM-1)",
      "Tür: Düzeltme çıkışı",
      "Tarih: 01.12.2026 – 15.12.2026",
    ]);
  });
  it.each([
    [{ ilk: "2026-12-15", son: "2026-12-15" }, "Tarih: 15.12.2026"],
    [{ ilk: "2026-12-15" }, "Tarih: 15.12.2026 ve sonrası"],
    [{ son: "2026-12-15" }, "Tarih: 15.12.2026 ve öncesi"],
  ])("accepts the range %j", (raw, text) => {
    const parsed = parse(raw);
    expect(parsed.errors).toEqual({});
    expect(parsed.active).toEqual([text]);
  });
  it("refuses a reversed range and keeps both days in the form", () => {
    const parsed = parse({ ilk: "2026-12-15", son: "2026-12-14" });
    expect(parsed.errors).toEqual({ son: "Son gün, ilk günden önce olamaz." });
    expect(parsed.values).toMatchObject({
      ilk: "2026-12-15",
      son: "2026-12-14",
    });
    expect(parsed.active).toEqual([]);
  });
  it("reports unusable values instead of ignoring them", () => {
    const { errors } = parse({
      gecmisUrun: "x",
      tur: "toString",
      ilk: "2026-02-30",
      son: "dün",
    });
    expect(Object.keys(errors).sort()).toEqual([
      "gecmisUrun",
      "ilk",
      "son",
      "tur",
    ]);
  });
  it("treats blank fields as no filter", () => {
    const parsed = parse({ gecmisUrun: "", tur: " ", ilk: "", son: "" });
    expect(parsed.errors).toEqual({});
    expect(parsed.active).toEqual([]);
  });
});
