import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "./csv";

describe("parseCsv", () => {
  it("parses simple rows and skips blank lines", () => {
    expect(parseCsv("a,b,c\n1,2,3\n\n4,5,6")).toEqual([
      ["a", "b", "c"],
      ["1", "2", "3"],
      ["4", "5", "6"],
    ]);
  });

  it("handles quotes, escaped quotes, commas, and newlines", () => {
    const csv = 'name,note\r\n"Smith, J","He said ""hi""\nthen left"\r\n';
    expect(parseCsv(csv)).toEqual([
      ["name", "note"],
      ["Smith, J", 'He said "hi"\nthen left'],
    ]);
  });

  it("strips a UTF-8 BOM and keeps empty fields", () => {
    expect(parseCsv("﻿a,,c")).toEqual([["a", "", "c"]]);
  });
});

describe("toCsv", () => {
  it("escapes special characters and round-trips", () => {
    const rows = [["plain", 'with "quotes"', "with,comma", "multi\nline"]];
    const csv = toCsv(rows);
    expect(csv).toBe('plain,"with ""quotes""","with,comma","multi\nline"\r\n');
    expect(parseCsv(csv)).toEqual(rows);
  });

  it("neutralizes spreadsheet formulas in text but not numbers", () => {
    expect(toCsv([["=HYPERLINK(\"x\")", "@SUM(A1)", "-cmd", -5]])).toBe(
      `"'=HYPERLINK(""x"")",'@SUM(A1),'-cmd,-5\r\n`,
    );
  });
});
