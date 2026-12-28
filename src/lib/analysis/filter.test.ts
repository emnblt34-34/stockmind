import { describe, expect, it } from "vitest";
import { parseAnalysisFilter } from "./filter";

const categories = [
  { id: "3f0c2a52-7f0e-4a53-9a39-0d6a1f4f7c11", name: "Çevre" },
];

describe("parseAnalysisFilter", () => {
  it("reads the shared filters and the result", () => {
    const parsed = parseAnalysisFilter(
      { ara: " klavye ", kategori: categories[0].id, sonuc: "siparis" },
      categories,
    );
    expect(parsed).toEqual({
      filter: {
        search: "klavye",
        categoryId: categories[0].id,
        outcome: "siparis",
      },
      values: { ara: "klavye", kategori: categories[0].id, sonuc: "siparis" },
      errors: {},
      active: [
        "Arama: “klavye”",
        "Kategori: Çevre",
        "Analiz sonucu: Sipariş önerilen",
      ],
    });
  });
  it("reports unusable values and ignores the filter of another page", () => {
    const { errors } = parseAnalysisFilter(
      { kategori: "x", sonuc: "toString" },
      categories,
    );
    expect(Object.keys(errors).sort()).toEqual(["kategori", "sonuc"]);
    const other = parseAnalysisFilter({ stok: "az" }, categories);
    expect(other.errors).toEqual({});
    expect(other.active).toEqual([]);
    expect(other.filter.outcome).toBeNull();
  });
});
