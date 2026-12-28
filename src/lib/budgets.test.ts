import { beforeEach, describe, expect, it } from "vitest";
import { setup } from "@/test/fixtures";
import { budgetHealth, budgetLines, setBudget } from "./budgets";
import { createTransaction } from "./transactions";
import { createUser } from "./users";

let ctx: ReturnType<typeof setup>;

function spend(categoryId: string, amountCents: number, occurredOn = "2026-03-05") {
  createTransaction(ctx.db, ctx.user.id, {
    kind: "expense",
    amountCents,
    description: "",
    occurredOn,
    categoryId,
  });
}

beforeEach(() => {
  ctx = setup();
});

describe("setBudget", () => {
  it("creates, updates, and clears a budget", () => {
    const dining = ctx.category("Dining");
    const line = () => budgetLines(ctx.db, ctx.user.id, "2026-03").find((l) => l.name === "Dining")!;

    expect(setBudget(ctx.db, ctx.user.id, dining.id, 20000)).toBe(true);
    expect(line().budgetCents).toBe(20000);

    setBudget(ctx.db, ctx.user.id, dining.id, 30000);
    expect(line().budgetCents).toBe(30000);

    setBudget(ctx.db, ctx.user.id, dining.id, null);
    expect(line().budgetCents).toBeNull();
  });

  it("refuses income categories and other users' categories", () => {
    const other = createUser(ctx.db, { email: "o@example.com", name: "O", passwordHash: "x" });
    expect(setBudget(ctx.db, ctx.user.id, ctx.category("Salary").id, 100)).toBe(false);
    expect(setBudget(ctx.db, other.id, ctx.category("Dining").id, 100)).toBe(false);
  });
});

describe("budgetLines", () => {
  it("reports spending against budget for the month, budgeted lines first", () => {
    const dining = ctx.category("Dining");
    const transport = ctx.category("Transport");
    setBudget(ctx.db, ctx.user.id, transport.id, 10000);
    spend(transport.id, 4000);
    spend(transport.id, 9999, "2026-04-02"); // different month
    spend(dining.id, 1500);

    const lines = budgetLines(ctx.db, ctx.user.id, "2026-03", new Date(2026, 5, 1));

    expect(lines[0]).toMatchObject({
      name: "Transport",
      budgetCents: 10000,
      spentCents: 4000,
      ratio: 0.4,
      health: "ok",
    });
    expect(lines.find((l) => l.name === "Dining")).toMatchObject({
      budgetCents: null,
      spentCents: 1500,
      health: null,
    });
    expect(lines.every((l) => l.name !== "Salary")).toBe(true);
  });

  it("projects spending at the current pace", () => {
    const dining = ctx.category("Dining");
    setBudget(ctx.db, ctx.user.id, dining.id, 30000);
    spend(dining.id, 10000);

    // 10 of 31 days into March: $100 spent → ~$310 projected, over the $300 budget.
    const [line] = budgetLines(ctx.db, ctx.user.id, "2026-03", new Date(2026, 2, 10));
    expect(line.projectedCents).toBe(31000);
    expect(line.health).toBe("warning");
  });
});

describe("budgetHealth", () => {
  it("classifies spending", () => {
    expect(budgetHealth(5000, 10000, 9000)).toBe("ok");
    expect(budgetHealth(8500, 10000, 9000)).toBe("warning");
    expect(budgetHealth(5000, 10000, 12000)).toBe("warning");
    expect(budgetHealth(10001, 10000, 10001)).toBe("over");
  });
});
