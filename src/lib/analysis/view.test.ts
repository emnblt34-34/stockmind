import { describe, expect, it } from "vitest";
import { type AnalysisSource, analyze } from "./suggestion";
import { explain, formatAverage, formatDaysLeft } from "./view";

const reasons = (change: Partial<AnalysisSource> = {}) =>
  explain(
    analyze(
      {
        id: "1",
        name: "Mekanik Klavye",
        sku: "SM-1002",
        stock: 15,
        issued: 90,
        leadTimeDays: 7,
        safetyDays: 3,
        minimumStock: 0,
        critical: false,
        trackingStart: "2026-01-01T00:00:00.000000",
        ...change,
      },
      "2026-12-28",
    ),
  );

describe("explain", () => {
  it("shows every step of the example", () => {
    expect(reasons()).toEqual([
      "90 adet çıkış ÷ 30 gün = günde 3,0 adet.",
      "15 adet stok ÷ 3,0 → yeterlilik 5 gün.",
      "3,0 × (7 tedarik + 3 güvenlik) gün = 30 adet gerekir; 30 − 15 = 15 adet önerilir.",
    ]);
  });
  it("marks rounded values", () => {
    expect(reasons({ issued: 100 })).toEqual([
      "100 adet çıkış ÷ 30 gün = günde ≈3,33 adet.",
      "15 adet stok ÷ ≈3,33 → yeterlilik 4 gün.",
      "≈3,33 × (7 tedarik + 3 güvenlik) gün = ≈33,33 adet gerekir; ≈33,33 − 15 yukarı yuvarlanınca 19 adet önerilir.",
    ]);
  });
  it("gives no order when the stock is enough", () => {
    expect(reasons({ stock: 40 }).at(-1)).toBe(
      "3,0 × (7 tedarik + 3 güvenlik) gün = 30 adet gerekir; eldeki stok bunu karşılıyor.",
    );
  });
  it("says what is missing instead of a number", () => {
    // Added in the middle of 20 December: 21 to 27 December are complete.
    expect(reasons({ trackingStart: "2026-12-20T14:00:00.000000" })).toEqual([
      "Ürün 20.12.2026 tarihinden beri izleniyor: 30 tamamlanmış günün 7 günü doldu.",
      "Hesap en erken 20.01.2027 tarihinde yapılabilir.",
    ]);
    expect(reasons({ issued: 0 })).toEqual([
      "Son 30 tamamlanmış günde stok çıkışı yok; yeterlilik ve sipariş miktarı hesaplanmaz.",
    ]);
    expect(reasons({ leadTimeDays: 0, safetyDays: 0 }).at(-1)).toContain(
      "Tedarik ve güvenlik günleri 0 olduğu için",
    );
  });
  it("names the minimum when the stock is critical", () => {
    const critical = { critical: true, issued: 0 };
    expect(reasons({ ...critical, minimumStock: 20 })[0]).toBe(
      "Stok, minimumun (20 adet) altında.",
    );
    expect(reasons({ ...critical, minimumStock: 15 })[0]).toBe(
      "Stok, minimuma (15 adet) eşit.",
    );
  });
});

describe("numbers", () => {
  it("never shows a small average as zero", () => {
    expect(formatAverage(1 / 30)).toBe("0,03");
    expect(formatAverage(3)).toBe("3,0");
    expect(formatAverage(1234.5)).toBe("1.234,5");
  });
  it("does not claim a day it cannot know", () => {
    expect(formatDaysLeft(0, 0)).toBe("0 gün");
    expect(formatDaysLeft(0, 2)).toBe("1 günden az");
    expect(formatDaysLeft(365, 9)).toBe("365 gün");
    expect(formatDaysLeft(366, 9)).toBe("1 yıldan uzun");
  });
});
