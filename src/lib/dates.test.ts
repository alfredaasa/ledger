import { describe, expect, it } from "vitest";
import { currentMonth, formatMonth, isValidMonth, monthProgress, monthRange, shiftMonth } from "./dates";

describe("months", () => {
  it("validates month strings", () => {
    expect(isValidMonth("2026-03")).toBe(true);
    expect(isValidMonth("2026-13")).toBe(false);
    expect(isValidMonth("2026-3")).toBe(false);
    expect(isValidMonth(undefined)).toBe(false);
  });

  it("shifts across year boundaries", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-05", -5)).toBe("2025-12");
  });

  it("builds a half-open date range", () => {
    expect(monthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2027-01-01" });
  });

  it("formats months", () => {
    expect(formatMonth("2026-03")).toBe("March 2026");
    expect(formatMonth("2026-03", "short")).toBe("Mar 26");
  });

  it("knows the current month", () => {
    expect(currentMonth(new Date(2026, 6, 4))).toBe("2026-07");
  });

  it("reports progress through a month", () => {
    const now = new Date(2026, 1, 10); // Feb 10, 2026
    expect(monthProgress("2026-02", now)).toEqual({ days: 28, elapsed: 10 });
    expect(monthProgress("2026-01", now)).toEqual({ days: 31, elapsed: 31 });
    expect(monthProgress("2026-03", now)).toEqual({ days: 31, elapsed: 0 });
  });
});
