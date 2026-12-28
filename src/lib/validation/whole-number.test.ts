import { describe, expect, it } from "vitest";
import { parseWholeNumber } from "./whole-number";

describe("parseWholeNumber", () => {
  it.each([
    ["0", 0],
    [" 007 ", 7],
    ["2147483647", 2_147_483_647],
  ])("reads %j as %j", (input, value) => {
    expect(parseWholeNumber(input)).toEqual({ ok: true, value });
  });
  it.each([
    null,
    5,
    "",
    " ",
    "-1",
    "-0",
    "+1",
    "1.5",
    "1,5",
    "1.000",
    "1e3",
    "0x10",
    "NaN",
    "Infinity",
    "٣",
    "2147483648",
    "9".repeat(400),
  ])("rejects %j", (input) => {
    expect(parseWholeNumber(input).ok).toBe(false);
  });
  it("needs at least 1 for a movement quantity", () => {
    expect(parseWholeNumber("1", 1)).toEqual({ ok: true, value: 1 });
    expect(parseWholeNumber("2147483647", 1).ok).toBe(true);
    for (const input of ["", "0", "000", "-1", "1.5", "1,5", "2147483648"])
      expect(parseWholeNumber(input, 1).ok).toBe(false);
  });
});
