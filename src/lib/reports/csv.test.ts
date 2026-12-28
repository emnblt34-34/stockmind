import { describe, expect, it } from "vitest";
import { type Cell, safeText, toCsv } from "./csv";

const line = (...cells: Cell[]) =>
  toCsv(
    cells.map((cell, index) => [`S${index}`, () => cell]),
    [null],
  ).split("\r\n")[1];

describe("toCsv", () => {
  it("starts with a byte order mark and ends every line with CRLF", () => {
    expect(toCsv<string>([["Ürün", (row) => row]], ["Şarj", "İğne"])).toBe(
      '\uFEFF"Ürün"\r\n"Şarj"\r\n"İğne"\r\n',
    );
    expect(toCsv([["Ürün", () => ""]], [])).toBe('\uFEFF"Ürün"\r\n');
  });
  it("quotes text, so separators and line ends stay in the cell", () => {
    expect(line("a;b", "a,b", '5" ekran', "a\nb", "a\r\nb")).toBe(
      ['"a;b"', '"a,b"', '"5"" ekran"', '"a\nb"', '"a'].join(";"),
    );
  });
  it("keeps numbers as numbers and a missing value empty", () => {
    expect(line(0, -7, 3.33, 2_147_483_647, null, "")).toBe(
      '0;-7;3,33;2147483647;;""',
    );
  });
});

describe("safeText", () => {
  it.each([
    "=1+1",
    "+1",
    "-1",
    "@SUM(1;1)",
    "- 1+1",
    "  =1+1",
    "\u00a0=1+1",
    "\u200b=1+1",
    "\t=1+1",
    "\tmetin",
    "\rmetin",
    "\nmetin",
    "＝1+1",
    "－1",
  ])("makes %j harmless", (text) => {
    expect(safeText(text)).toBe(`'${text}`);
    expect(line(text)?.startsWith(`"'`)).toBe(true);
  });
  it.each(["Kablo", "A=1", "SM-1002", "5-3", "%50", "'=1+1", " iki", ""])(
    "leaves %j alone",
    (text) => {
      expect(safeText(text)).toBe(text);
    },
  );
  it("doubles the quotes of a neutralised cell too", () => {
    expect(line('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
  });
});
