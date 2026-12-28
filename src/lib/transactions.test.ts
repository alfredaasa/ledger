import { beforeEach, describe, expect, it } from "vitest";
import { setup } from "@/test/fixtures";
import { createCategory, deleteCategory, DuplicateCategoryError, listCategories } from "./categories";
import {
  createTransaction,
  deleteTransaction,
  InvalidCategoryError,
  listTransactions,
  type TransactionInput,
  updateTransaction,
} from "./transactions";
import { createUser } from "./users";
import { transactionFormSchema } from "./validation";

let ctx: ReturnType<typeof setup>;

const expense = (overrides: Partial<TransactionInput> = {}): TransactionInput => ({
  kind: "expense",
  amountCents: 1000,
  description: "Coffee",
  occurredOn: "2026-03-10",
  categoryId: null,
  ...overrides,
});

beforeEach(() => {
  ctx = setup();
});

describe("transactions", () => {
  it("creates a transaction with its category details", () => {
    const groceries = ctx.category("Groceries");
    const tx = createTransaction(ctx.db, ctx.user.id, expense({ categoryId: groceries.id }));

    expect(tx).toMatchObject({
      amountCents: 1000,
      categoryName: "Groceries",
      categoryColor: groceries.color,
    });
  });

  it("rejects a category of the wrong kind", () => {
    const salary = ctx.category("Salary");
    expect(() =>
      createTransaction(ctx.db, ctx.user.id, expense({ categoryId: salary.id })),
    ).toThrow(InvalidCategoryError);
  });

  it("rejects another user's category", () => {
    const other = createUser(ctx.db, { email: "other@example.com", name: "O", passwordHash: "x" });
    const theirs = listCategories(ctx.db, other.id, "expense")[0];
    expect(() =>
      createTransaction(ctx.db, ctx.user.id, expense({ categoryId: theirs.id })),
    ).toThrow(InvalidCategoryError);
  });

  it("filters by month, kind, category, and search", () => {
    const dining = ctx.category("Dining");
    createTransaction(ctx.db, ctx.user.id, expense({ description: "Lunch", categoryId: dining.id }));
    createTransaction(ctx.db, ctx.user.id, expense({ description: "Bus", occurredOn: "2026-04-01" }));
    createTransaction(ctx.db, ctx.user.id, {
      ...expense({ description: "Paycheck", amountCents: 500000 }),
      kind: "income",
    });

    const list = (filters: Parameters<typeof listTransactions>[2]) =>
      listTransactions(ctx.db, ctx.user.id, filters).items.map((t) => t.description);

    expect(list({ month: "2026-03" }).sort()).toEqual(["Lunch", "Paycheck"]);
    expect(list({ kind: "income" })).toEqual(["Paycheck"]);
    expect(list({ categoryId: dining.id })).toEqual(["Lunch"]);
    expect(list({ categoryId: "none", kind: "expense" })).toEqual(["Bus"]);
    expect(list({ search: "lun" })).toEqual(["Lunch"]);
  });

  it("treats LIKE wildcards in search literally", () => {
    createTransaction(ctx.db, ctx.user.id, expense({ description: "50% off sale" }));
    createTransaction(ctx.db, ctx.user.id, expense({ description: "500 widgets" }));

    const items = listTransactions(ctx.db, ctx.user.id, { search: "50%" }).items;
    expect(items.map((t) => t.description)).toEqual(["50% off sale"]);
  });

  it("paginates newest first with totals over all pages", () => {
    for (let day = 1; day <= 7; day++) {
      createTransaction(ctx.db, ctx.user.id, expense({ occurredOn: `2026-03-0${day}`, description: `D${day}` }));
    }

    const page = listTransactions(ctx.db, ctx.user.id, {}, 2, 3);
    expect(page).toMatchObject({ total: 7, page: 2, pageCount: 3, expenseCents: 7000 });
    expect(page.items.map((t) => t.description)).toEqual(["D4", "D3", "D2"]);

    // Out-of-range pages are clamped.
    expect(listTransactions(ctx.db, ctx.user.id, {}, 99, 3).page).toBe(3);
  });

  it("only updates and deletes the owner's transactions", () => {
    const tx = createTransaction(ctx.db, ctx.user.id, expense());
    const other = createUser(ctx.db, { email: "x@example.com", name: "X", passwordHash: "x" });

    expect(updateTransaction(ctx.db, other.id, tx.id, expense({ amountCents: 1 }))).toBeUndefined();
    expect(deleteTransaction(ctx.db, other.id, tx.id)).toBe(false);

    expect(updateTransaction(ctx.db, ctx.user.id, tx.id, expense({ amountCents: 2500 }))?.amountCents).toBe(2500);
    expect(deleteTransaction(ctx.db, ctx.user.id, tx.id)).toBe(true);
  });
});

describe("categories", () => {
  it("rejects duplicate names", () => {
    expect(() =>
      createCategory(ctx.db, ctx.user.id, { name: "groceries", kind: "expense", color: "#000000" }),
    ).toThrow(DuplicateCategoryError);
  });

  it("leaves transactions uncategorized when a category is deleted", () => {
    const dining = ctx.category("Dining");
    const tx = createTransaction(ctx.db, ctx.user.id, expense({ categoryId: dining.id }));

    deleteCategory(ctx.db, ctx.user.id, dining.id);

    const [after] = listTransactions(ctx.db, ctx.user.id).items;
    expect(after).toMatchObject({ id: tx.id, categoryId: null, categoryName: null });
  });
});

describe("transactionFormSchema", () => {
  it("converts form input into a transaction", () => {
    const result = transactionFormSchema.parse({
      kind: "expense",
      amount: "$12.50",
      description: "  Books ",
      occurredOn: "2026-03-01",
      categoryId: "",
    });
    expect(result).toEqual({
      kind: "expense",
      amountCents: 1250,
      description: "Books",
      occurredOn: "2026-03-01",
      categoryId: null,
    });
  });

  it("reports a friendly amount error", () => {
    const result = transactionFormSchema.safeParse({
      kind: "expense",
      amount: "-3",
      occurredOn: "2026-03-01",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({ path: ["amount"] });
  });
});
