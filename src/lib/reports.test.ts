import { beforeEach, describe, expect, it } from "vitest";
import { setup } from "@/test/fixtures";
import { monthlyTrend, monthSummary, spendingByCategory } from "./reports";
import { createTransaction, type TransactionInput } from "./transactions";

let ctx: ReturnType<typeof setup>;

function add(input: Partial<TransactionInput>) {
  createTransaction(ctx.db, ctx.user.id, {
    kind: "expense",
    amountCents: 1000,
    description: "",
    occurredOn: "2026-03-15",
    categoryId: null,
    ...input,
  });
}

beforeEach(() => {
  ctx = setup();
});

describe("monthSummary", () => {
  it("totals income and expenses for the month only", () => {
    add({ kind: "income", amountCents: 400000, categoryId: ctx.category("Salary").id });
    add({ amountCents: 150000 });
    add({ amountCents: 9999, occurredOn: "2026-04-01" }); // next month

    expect(monthSummary(ctx.db, ctx.user.id, "2026-03")).toEqual({
      incomeCents: 400000,
      expenseCents: 150000,
      netCents: 250000,
      transactionCount: 2,
      savingsRate: 0.625,
    });
  });

  it("has no savings rate without income", () => {
    add({ amountCents: 500 });
    expect(monthSummary(ctx.db, ctx.user.id, "2026-03").savingsRate).toBeNull();
  });
});

describe("spendingByCategory", () => {
  it("groups expenses by category with shares, largest first", () => {
    const dining = ctx.category("Dining");
    const housing = ctx.category("Housing");
    add({ amountCents: 2500, categoryId: dining.id });
    add({ amountCents: 2500, categoryId: dining.id });
    add({ amountCents: 15000, categoryId: housing.id });
    add({ amountCents: 5000 }); // uncategorized
    add({ kind: "income", amountCents: 99999, categoryId: ctx.category("Salary").id });

    const result = spendingByCategory(ctx.db, ctx.user.id, "2026-03");

    expect(result.map((r) => [r.name, r.cents, r.share])).toEqual([
      ["Housing", 15000, 0.6],
      ["Dining", 5000, 0.2],
      ["Uncategorized", 5000, 0.2],
    ]);
  });
});

describe("monthlyTrend", () => {
  it("returns every month in the window, filling gaps with zero", () => {
    add({ amountCents: 100, occurredOn: "2025-12-31" });
    add({ amountCents: 200, occurredOn: "2026-02-01" });
    add({ kind: "income", amountCents: 300, occurredOn: "2026-02-28" });
    add({ amountCents: 999, occurredOn: "2025-10-31" }); // outside window

    expect(monthlyTrend(ctx.db, ctx.user.id, "2026-02", 4)).toEqual([
      { month: "2025-11", incomeCents: 0, expenseCents: 0 },
      { month: "2025-12", incomeCents: 0, expenseCents: 100 },
      { month: "2026-01", incomeCents: 0, expenseCents: 0 },
      { month: "2026-02", incomeCents: 300, expenseCents: 200 },
    ]);
  });
});
