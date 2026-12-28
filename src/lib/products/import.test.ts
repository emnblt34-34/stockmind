import { describe, expect, it } from "vitest";
import { IMPORT_MAX_ROWS, parseImport, parseTable } from "./import";

describe("parseTable", () => {
  it("reads a copied sheet, a Turkish and an English CSV alike", () => {
    const wanted = [
      ["Ad", "Kod"],
      ["Fare", "A1"],
    ];
    expect(parseTable("Ad\tKod\r\nFare\tA1")).toEqual(wanted);
    expect(parseTable('\uFEFF"Ad";"Kod"\n"Fare";"A1"')).toEqual(wanted);
    expect(parseTable("Ad,Kod\nFare,A1")).toEqual(wanted);
  });
  it("keeps separators, quotes and lines inside a quoted cell", () => {
    expect(parseTable('a;b\n"5"" ekran; siyah\nmat";x')[1]).toEqual([
      '5" ekran; siyah\nmat',
      "x",
    ]);
  });
});

describe("parseImport", () => {
  const head = "Ürün adı\tÜrün kodu\tKategori\tStok\tAlış fiyatı\tBarkod";
  it("needs only name, code and category", () => {
    const result = parseImport("KATEGORİ;SKU;AD\nKablo;sm-1;USB Kablo");
    expect(result).toMatchObject({
      ok: true,
      rows: [
        {
          category: "Kablo",
          opening: 0,
          product: {
            name: "USB Kablo",
            sku: "SM-1",
            minimumStock: 0,
            purchasePrice: null,
          },
        },
      ],
    });
  });
  it("reads prices as Excel writes them", () => {
    const result = parseImport(
      `${head}\nA\tA1\tK\t5\t₺1.250,50\t\nB\tB1\tK\t\t149,90 TL\t`,
    );
    expect(
      result.ok && result.rows.map((row) => row.product.purchasePrice),
    ).toEqual([125_050, 14_990]);
  });
  it("never guesses an unclear price or stock", () => {
    const result = parseImport(`${head}\nA\tA1\tK\t1.250\t1.250\t`);
    expect(result.ok && result.rows).toEqual([]);
    expect(result.ok && result.preview[0].errors).toHaveLength(2);
  });
  it("tells the line of every mistake at once", () => {
    const result = parseImport(
      `${head}\nA\tA1\tK\t1\t\t12345\n\n\tB 1\t\t-1\t\t\nC\ta1\tK\t1\t\t\nD\tD1\tK\t1\t\t12345`,
    );
    expect(
      result.ok &&
        result.preview.map(({ line, errors }) => [line, errors.length]),
    ).toEqual([
      [2, 0],
      [4, 4],
      [5, 1],
      [6, 1],
    ]);
    expect(result.ok && result.rows).toHaveLength(1);
  });
  it("refuses what is not such a table", () => {
    for (const text of [
      undefined,
      "",
      "merhaba",
      head,
      "Ad\tAd\tKod\tKategori\nA\tB\tC\tD",
      `${head}\n${"A\tB\tC\n".repeat(IMPORT_MAX_ROWS + 1)}`,
    ])
      expect(parseImport(text).ok).toBe(false);
  });
});
