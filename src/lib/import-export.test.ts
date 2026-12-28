import { beforeEach, describe, expect, it } from "vitest";
import { setup } from "@/test/fixtures";
import { listCategories } from "./categories";
import { parseCsv } from "./csv";
import { exportTransactions, importTransactions } from "./import-export";
import { listTransactions } from "./transactions";

let ctx: ReturnType<typeof setup>;

beforeEach(() => {
  ctx = setup();
});

describe("importTransactions", () => {
  it("imports rows, matching categories case-insensitively", () => {
    const csv = [
      "Date,Type,Amount,Category,Description",
      "2026-03-01,expense,42.10,groceries,Weekly shop",
      "2026-03-02,income,2500,Salary,March pay",
    ].join("\n");

    const result = importTransactions(ctx.db, ctx.user.id, csv);

    expect(result).toEqual({ imported: 2, createdCategories: [], errors: [] });
    const items = listTransactions(ctx.db, ctx.user.id).items;
    expect(items.map((t) => [t.occurredOn, t.kind, t.amountCents, t.categoryName])).toEqual([
      ["2026-03-02", "income", 250000, "Salary"],
      ["2026-03-01", "expense", 4210, "Groceries"],
    ]);
  });

  it("infers the type from the sign when there is no type column", () => {
    const csv = "description,amount,date\nRefund,15.00,2026-03-05\nCoffee,-3.50,2026-03-06";
    importTransactions(ctx.db, ctx.user.id, csv);

    const items = listTransactions(ctx.db, ctx.user.id).items;
    expect(items.map((t) => [t.description, t.kind, t.amountCents])).toEqual([
      ["Coffee", "expense", 350],
      ["Refund", "income", 1500],
    ]);
  });

  it("creates unknown categories once", () => {
    const csv = "date,amount,type,category\n2026-03-01,10,expense,Pets\n2026-03-02,12,expense,pets";
    const result = importTransactions(ctx.db, ctx.user.id, csv);

    expect(result.createdCategories).toEqual(["Pets"]);
    expect(listCategories(ctx.db, ctx.user.id, "expense").filter((c) => c.name === "Pets")).toHaveLength(1);
  });

  it("skips invalid rows and reports their line numbers", () => {
    const csv = [
      "date,type,amount",
      "2026-02-30,expense,10",
      "2026-03-01,expense,abc",
      "2026-03-01,transfer,10",
      "2026-03-01,expense,10",
    ].join("\n");

    const result = importTransactions(ctx.db, ctx.user.id, csv);

    expect(result.imported).toBe(1);
    expect(result.errors.map((e) => e.line)).toEqual([2, 3, 4]);
    expect(result.errors[0].message).toMatch(/Invalid date/);
  });

  it("requires date and amount columns", () => {
    const result = importTransactions(ctx.db, ctx.user.id, "when,how much\n2026-01-01,5");
    expect(result.imported).toBe(0);
    expect(result.errors[0].message).toMatch(/"date" and "amount"/);
  });
});

describe("exportTransactions", () => {
  it("exports CSV that imports back to the same data", () => {
    const csv = [
      "date,type,amount,category,description",
      '2026-03-01,expense,42.10,Groceries,"Milk, eggs"',
      "2026-04-02,income,2500.00,Salary,=1+1",
    ].join("\n");
    importTransactions(ctx.db, ctx.user.id, csv);

    const exported = exportTransactions(ctx.db, ctx.user.id);
    const rows = parseCsv(exported);

    expect(rows).toEqual([
      ["date", "type", "amount", "category", "description"],
      ["2026-03-01", "expense", "42.10", "Groceries", "Milk, eggs"],
      ["2026-04-02", "income", "2500.00", "Salary", "'=1+1"],
    ]);

    const marchOnly = parseCsv(exportTransactions(ctx.db, ctx.user.id, "2026-03"));
    expect(marchOnly).toHaveLength(2);
  });
});
