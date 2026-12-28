import { describe, expect, it } from "vitest";
import { parseProductFilter } from "./filter";

const categories = [
  { id: "3f0c2a52-7f0e-4a53-9a39-0d6a1f4f7c11", name: "Çevre" },
];

describe("parseProductFilter", () => {
  it("reads every filter and describes it", () => {
    const parsed = parseProductFilter(
      {
        ara: "  kablosuz   mouse ",
        kategori: categories[0].id,
        stok: "kritik",
      },
      categories,
    );
    expect(parsed.filter).toEqual({
      search: "kablosuz mouse",
      categoryId: categories[0].id,
      critical: true,
    });
    expect(parsed.errors).toEqual({});
    expect(parsed.active).toEqual([
      "Arama: “kablosuz mouse”",
      "Kategori: Çevre",
      "Stok durumu: Kritik stok",
    ]);
  });
  it("treats blank fields as no filter", () => {
    const parsed = parseProductFilter(
      { ara: "  ", kategori: "", stok: "" },
      categories,
    );
    expect(parsed.filter).toEqual({
      search: null,
      categoryId: null,
      critical: false,
    });
    expect(parsed.errors).toEqual({});
    expect(parsed.active).toEqual([]);
  });
  it("reports unusable values instead of ignoring them", () => {
    const { errors, active } = parseProductFilter(
      { ara: "a\u0000b", kategori: "x", stok: "az" },
      categories,
    );
    expect(Object.keys(errors).sort()).toEqual(["ara", "kategori", "stok"]);
    expect(active).toEqual([]);
    expect(
      parseProductFilter({ ara: "ş".repeat(201) }, categories).errors.ara,
    ).toContain("200");
    expect(
      parseProductFilter({ ara: "ş".repeat(200) }, categories).errors,
    ).toEqual({});
  });
});
