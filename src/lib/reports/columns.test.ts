import { describe, expect, it } from "vitest";
import { type AnalysisSource, analyze } from "../analysis/suggestion";
import type { MovementRow } from "../movements/data";
import {
  analysisColumns,
  formatTime,
  movementColumns,
  productColumns,
} from "./columns";
import type { Column } from "./csv";

const read = <Row>(columns: Column<Row>[], row: Row) =>
  Object.fromEntries(columns.map(([title, cell]) => [title, cell(row)]));

describe("report columns", () => {
  it("names the stock of a product as the list does", () => {
    const status = (
      currentStock: number,
      minimumStock: number,
      archived = false,
    ) =>
      read(productColumns, {
        id: "1",
        name: "Klavye",
        sku: "SM-1",
        category: "Çevre",
        currentStock,
        minimumStock,
        archived,
      })["Stok durumu"];
    expect(status(5, 5)).toBe("Kritik stok");
    expect(status(6, 5)).toBe("Yeterli stok");
    expect(status(0, 5, true)).toBe("Arşivlendi");
  });

  it("gives a movement its sign, both stocks and Türkiye time", () => {
    const row: MovementRow = {
      id: "1",
      occurredAt: new Date("2026-12-31T21:00:00Z"),
      productName: "Klavye",
      sku: "SM-1",
      type: "out",
      quantity: 7,
      stockAfter: 13,
      reason: null,
      actor: null,
    };
    expect(read(movementColumns, row)).toEqual({
      "Tarih ve saat (Türkiye)": "2027-01-01 00:00:00",
      "Ürün adı": "Klavye",
      "Ürün kodu (SKU)": "SM-1",
      "Hareket türü": "Stok çıkışı",
      "Stok değişimi (adet)": -7,
      "Önceki stok (adet)": 20,
      "Yeni stok (adet)": 13,
      Açıklama: null,
      "İşlemi yapan": "Bilinmiyor",
    });
    expect(formatTime(new Date("2015-01-09T21:59:59.999Z"))).toBe(
      "2015-01-09 23:59:59",
    );
  });

  const figures = (change: Partial<AnalysisSource>) =>
    Object.values(
      read(
        analysisColumns("2026-12-28", 30),
        analyze(
          {
            id: "1",
            name: "Klavye",
            sku: "SM-1",
            stock: 15,
            issued: 100,
            leadTimeDays: 7,
            safetyDays: 3,
            minimumStock: 0,
            critical: false,
            trackingStart: "2026-01-01T00:00:00.000000",
            ...change,
          },
          "2026-12-28",
        ),
      ),
    ).slice(5, 14);
  it("writes the figures of a calculated product as numbers", () => {
    expect(figures({})).toEqual([
      "2026-11-28",
      "2026-12-27",
      100,
      3.33,
      4,
      7,
      3,
      19,
      "Sipariş önerilen",
    ]);
    expect(figures({ stock: 40 }).slice(7)).toEqual([0, "Sipariş önerilmeyen"]);
  });
  it("never writes 0 for a figure that was not calculated", () => {
    expect(figures({ issued: 0 }).slice(2)).toEqual([
      0,
      null,
      null,
      7,
      3,
      null,
      "Bu dönemde çıkış yok",
    ]);
    expect(
      figures({ trackingStart: "2026-12-20T12:00:00.000000" }).slice(2),
    ).toEqual([null, null, null, 7, 3, null, "Yeterli veri yok"]);
  });
});
