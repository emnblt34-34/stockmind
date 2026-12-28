import { describe, expect, it } from "vitest";
import {
  formatDay,
  isDay,
  listHref,
  pageNumbers,
  pageOf,
  parsePage,
  readParam,
} from "./params";

describe("list address", () => {
  it("reads the first value and trims it", () => {
    expect(readParam({ ara: ["  a ", "b"] }, "ara")).toBe("a");
    expect(readParam({}, "ara")).toBe("");
  });
  it.each([
    ["3", 3],
    [" 12 ", 12],
    ["999999999", 999_999_999],
    ["0", 1],
    ["-2", 1],
    ["1.5", 1],
    ["1e3", 1],
    ["9999999999", 1],
    ["abc", 1],
    [undefined, 1],
  ])("reads page %j as %j", (sayfa, page) => {
    expect(parsePage({ sayfa })).toBe(page);
  });
  it("leaves empty values out and escapes the rest", () => {
    expect(listHref("/urunler", { ara: "a&b ş", kategori: "", sayfa: 2 })).toBe(
      "/urunler?ara=a%26b+%C5%9F&sayfa=2",
    );
    expect(listHref("/hareketler", { tur: null }, "#x")).toBe("/hareketler#x");
  });
  it.each([
    [1, 1, [1]],
    [1, 2, [1, 2]],
    [1, 9, [1, 2, 9]],
    [5, 9, [1, 4, 5, 6, 9]],
    [9, 9, [1, 8, 9]],
  ])("shows around page %j of %j", (page, pages, numbers) => {
    expect(pageNumbers(page, pages)).toEqual(numbers);
  });
});

describe("isDay", () => {
  it.each(["2026-12-15", "2028-02-29", "0001-01-01", "9999-12-31"])(
    "accepts %j",
    (day) => expect(isDay(day)).toBe(true),
  );
  it.each([
    "",
    "2026-02-29",
    "2026-13-01",
    "2026-04-31",
    "2026-00-10",
    "0000-01-01",
    "15.12.2026",
    "2026-12-15T00:00",
    "+12026-12-15",
    "2026-1-5",
  ])("rejects %j", (day) => expect(isDay(day)).toBe(false));
  it("is shown in the Turkish order", () => {
    expect(formatDay("2026-12-05")).toBe("05.12.2026");
  });
});

describe("pageOf", () => {
  const items = Array.from({ length: 51 }, (_, index) => index + 1);
  it("cuts one page and stays inside the list", () => {
    expect(pageOf(items, 1).rows).toEqual(items.slice(0, 25));
    expect(pageOf(items, 3)).toEqual({ page: 3, pages: 3, rows: [51] });
    expect(pageOf(items, 99).page).toBe(3);
    expect(pageOf(items.slice(0, 50), 3)).toMatchObject({ page: 2, pages: 2 });
    expect(pageOf([], 4)).toEqual({ page: 1, pages: 1, rows: [] });
  });
});
