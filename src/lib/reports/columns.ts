import {
  type AnalyzedProduct,
  addDays,
  outcomeOf,
  outcomes,
} from "../analysis/suggestion";
import { explain, stockStatus } from "../analysis/view";
import type { MovementRow } from "../movements/data";
import { movementSigns, movementTypes } from "../movements/input";
import type { ValuedProduct } from "../overview/valuation";
import type { ProductRow } from "../products/data";
import { productStatus } from "../products/status";
import type { Column } from "./csv";

export const productColumns: Column<ProductRow>[] = [
  ["Ürün adı", (row) => row.name],
  ["Ürün kodu (SKU)", (row) => row.sku],
  ["Kategori", (row) => row.category],
  ["Mevcut stok (adet)", (row) => row.currentStock],
  ["Minimum stok (adet)", (row) => row.minimumStock],
  ["Stok durumu", (row) => productStatus(row).label],
];

// Swedish writes "2026-12-28 14:05:33", which Excel reads as a date anywhere.
const time = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Istanbul",
  dateStyle: "short",
  timeStyle: "medium",
});
export const formatTime = (date: Date) => time.format(date);

const change = (row: MovementRow) => movementSigns[row.type] * row.quantity;

export const movementColumns: Column<MovementRow>[] = [
  ["Tarih ve saat (Türkiye)", (row) => formatTime(row.occurredAt)],
  ["Ürün adı", (row) => row.productName],
  ["Ürün kodu (SKU)", (row) => row.sku],
  ["Hareket türü", (row) => movementTypes[row.type]],
  ["Stok değişimi (adet)", change],
  ["Önceki stok (adet)", (row) => row.stockAfter - change(row)],
  ["Yeni stok (adet)", (row) => row.stockAfter],
  ["Açıklama", (row) => row.reason],
  ["İşlemi yapan", (row) => row.actor ?? "Bilinmiyor"],
];

/** The figures of a calculated product; for the others there is no number. */
const calculated = ({ suggestion }: AnalyzedProduct) =>
  suggestion.status === "hesaplandi" ? suggestion : null;

/** `today` is the day of the calculation; its window ends the day before. */
export const analysisColumns = (
  today: string,
  windowDays: number,
): Column<AnalyzedProduct>[] => [
  ["Ürün adı", (row) => row.name],
  ["Ürün kodu (SKU)", (row) => row.sku],
  ["Stok durumu", (row) => stockStatus(row).label],
  ["Mevcut stok (adet)", (row) => row.stock],
  ["Minimum stok (adet)", (row) => row.minimumStock],
  ["Dönemin ilk günü", () => addDays(today, -windowDays)],
  ["Dönemin son günü", () => addDays(today, -1)],
  [
    "Dönemdeki stok çıkışı (adet)",
    // With a short history the sum is not the use of the whole window.
    (row) => (row.suggestion.status === "veri-yok" ? null : row.issued),
  ],
  [
    "Günlük ortalama (adet)",
    (row) => {
      const average = calculated(row)?.average;
      return average === undefined ? null : Math.round(average * 100) / 100;
    },
  ],
  [
    "Yaklaşık yeterlilik (gün, aşağı yuvarlanmış)",
    (row) => calculated(row)?.daysLeft ?? null,
  ],
  ["Tedarik süresi (gün)", (row) => row.leadTimeDays],
  ["Güvenlik günü", (row) => row.safetyDays],
  ["Önerilen sipariş (adet)", (row) => calculated(row)?.order ?? null],
  ["Analiz sonucu", (row) => outcomes[outcomeOf(row)]],
  ["Gerekçe", (row) => explain(row).join(" ")],
];

const lira = (kurus: number | null) => (kurus === null ? null : kurus / 100);

export const valuationColumns = (
  classes: Map<string, string>,
): Column<ValuedProduct>[] => [
  ["Ürün adı", (row) => row.name],
  ["Ürün kodu (SKU)", (row) => row.sku],
  ["Kategori", (row) => row.category],
  ["Mevcut stok (adet)", (row) => row.stock],
  ["Alış fiyatı (TL)", (row) => lira(row.purchasePrice)],
  ["Satış fiyatı (TL)", (row) => lira(row.salePrice)],
  [
    "Stok maliyeti (TL)",
    (row) =>
      lira(row.purchasePrice === null ? null : row.stock * row.purchasePrice),
  ],
  ["Son 90 gün stok çıkışı (adet)", (row) => row.issued],
  ["Son çıkış günü", (row) => row.lastIssue],
  ["ABC sınıfı", (row) => classes.get(row.id) ?? null],
];
