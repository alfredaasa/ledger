import { describe, expect, it } from "vitest";
import { centsToInput, formatMoney, parseAmount } from "./money";

describe("parseAmount", () => {
  it.each([
    ["12", 1200],
    ["12.5", 1250],
    ["12.34", 1234],
    ["0.01", 1],
    ["$1,234.56", 123456],
    ["  7.00 ", 700],
  ])("parses %s", (input, cents) => {
    expect(parseAmount(input)).toBe(cents);
  });

  it.each(["", "0", "0.00", "-5", "12.345", "abc", "1e3", "12.", ".5"])("rejects %j", (input) => {
    expect(parseAmount(input)).toBeNull();
  });
});

describe("formatting", () => {
  it("formats cents as currency", () => {
    expect(formatMoney(123456)).toBe("$1,234.56");
    expect(formatMoney(5, "EUR")).toBe("€0.05");
  });

  it("converts cents to an input value", () => {
    expect(centsToInput(1250)).toBe("12.50");
  });
});
