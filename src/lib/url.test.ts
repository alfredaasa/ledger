import { describe, expect, it } from "vitest";
import { param, withQuery } from "./url";

describe("withQuery", () => {
  it("drops empty values and applies overrides", () => {
    expect(withQuery("/t", { month: "2026-03", q: "", kind: undefined }, { page: 2 })).toBe(
      "/t?month=2026-03&page=2",
    );
  });

  it("returns the bare path when there is nothing to add", () => {
    expect(withQuery("/t", { q: null })).toBe("/t");
  });

  it("encodes values", () => {
    expect(withQuery("/t", { q: "rent & bills" })).toBe("/t?q=rent+%26+bills");
  });
});

describe("param", () => {
  it("takes the first value of an array", () => {
    expect(param(["a", "b"])).toBe("a");
    expect(param("x")).toBe("x");
    expect(param(undefined)).toBeUndefined();
  });
});
