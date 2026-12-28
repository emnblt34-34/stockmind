import { describe, expect, it } from "vitest";
import { parseMovement, signedAdet } from "./input";

const valid = {
  productId: "3f0c2a52-7f0e-4a53-9a39-0d6a1f4f7c11",
  type: "in",
  quantity: " 20 ",
  reason: "  Tedarikçi   teslimatı ",
};

describe("parseMovement", () => {
  it("returns normalized values", () => {
    expect(parseMovement(valid)).toEqual({
      ok: true,
      movement: {
        productId: valid.productId,
        type: "in",
        quantity: 20,
        reason: "Tedarikçi teslimatı",
      },
    });
  });
  it.each(["", "   ", null])("stores %j as no explanation", (reason) => {
    const result = parseMovement({ ...valid, type: "opening", reason });
    expect(result.ok && result.movement.reason).toBe(null);
  });
  it("reports every wrong field at once", () => {
    expect(
      parseMovement({
        productId: "x",
        type: "",
        quantity: "0",
        reason: "a\u200bb",
      }),
    ).toEqual({
      ok: false,
      errors: {
        productId: "Bir ürün seçin.",
        type: "Hareket türünü seçin.",
        quantity: "Miktar en az 1 adet olmalı.",
        reason: "Açıklamada görünmeyen veya geçersiz karakter var.",
      },
    });
  });
  it.each(["adjustment", "toString", "IN", null])(
    "refuses the unknown type %j",
    (type) => {
      const result = parseMovement({ ...valid, type });
      expect(result).toEqual({
        ok: false,
        errors: { type: "Hareket türünü seçin." },
      });
    },
  );
  it("accepts an issue with a positive quantity only", () => {
    const issue = { ...valid, type: "out" };
    expect(parseMovement({ ...issue, quantity: "7" })).toMatchObject({
      ok: true,
      movement: { type: "out", quantity: 7 },
    });
    for (const quantity of ["0", "-7", "1,5"])
      expect(parseMovement({ ...issue, quantity }).ok).toBe(false);
  });
  it.each(["adjustment_in", "adjustment_out"])(
    "needs a reason for %s",
    (type) => {
      for (const reason of ["", "   ", "\u00a0", null])
        expect(parseMovement({ ...valid, type, reason })).toEqual({
          ok: false,
          errors: { reason: "Düzeltmenin gerekçesini yazın." },
        });
      expect(
        parseMovement({ ...valid, type, reason: " Sayım  farkı " }),
      ).toMatchObject({ ok: true, movement: { type, reason: "Sayım farkı" } });
      expect(
        parseMovement({ ...valid, type, reason: "Sayım", quantity: "-2" }).ok,
      ).toBe(false);
    },
  );
  it("shows the direction as text", () => {
    expect(signedAdet("in", 1200)).toBe("+1.200 adet");
    expect(signedAdet("opening", 5)).toBe("+5 adet");
    expect(signedAdet("out", 7)).toBe("−7 adet");
    expect(signedAdet("adjustment_in", 2)).toBe("+2 adet");
    expect(signedAdet("adjustment_out", 2)).toBe("−2 adet");
  });
  it("counts characters, not UTF-16 units", () => {
    expect(parseMovement({ ...valid, reason: "📦".repeat(1000) }).ok).toBe(
      true,
    );
    expect(parseMovement({ ...valid, reason: "ş".repeat(1001) }).ok).toBe(
      false,
    );
  });
});
