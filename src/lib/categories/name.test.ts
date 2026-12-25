import { describe, expect, it } from "vitest";
import { normalizeCategoryName } from "./name";

describe("normalizeCategoryName", () => {
  it("trims and collapses every kind of whitespace", () => {
    expect(normalizeCategoryName("  Kablo \t ve\u00a0\n Bağlantı ")).toEqual({
      ok: true,
      name: "Kablo ve Bağlantı",
    });
  });
  it("keeps Turkish letters and their case", () => {
    expect(normalizeCategoryName("Işık ÜRÜNLERİ")).toEqual({
      ok: true,
      name: "Işık ÜRÜNLERİ",
    });
  });
  it("composes decomposed letters", () => {
    expect(normalizeCategoryName("C\u0327evre")).toEqual({
      ok: true,
      name: "Çevre",
    });
  });
  it.each([null, undefined, 5, "", "   ", "\u00a0"])(
    "rejects empty input %j",
    (value) => {
      expect(normalizeCategoryName(value).ok).toBe(false);
    },
  );
  it("rejects invisible characters", () => {
    expect(normalizeCategoryName("Kab\u200blo").ok).toBe(false);
    expect(normalizeCategoryName("Kab\u0000lo").ok).toBe(false);
  });
  it("limits by character, like PostgreSQL char_length", () => {
    expect(normalizeCategoryName("ş".repeat(100)).ok).toBe(true);
    expect(normalizeCategoryName("📦".repeat(100)).ok).toBe(true);
    expect(normalizeCategoryName("ş".repeat(101)).ok).toBe(false);
  });
});
