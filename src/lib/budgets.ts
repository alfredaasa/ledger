import { findCategory } from "./categories";
import { all, type Db } from "./db";
import { monthProgress, monthRange } from "./dates";

export type BudgetHealth = "ok" | "warning" | "over";

export interface BudgetLine {
  categoryId: string;
  name: string;
  color: string;
  budgetCents: number | null;
  spentCents: number;
  /** spent / budget, or null without a budget. */
  ratio: number | null;
  /** Spending extrapolated to the end of the month at the current pace. */
  projectedCents: number;
  health: BudgetHealth | null;
}

export const WARNING_RATIO = 0.85;

export function budgetHealth(spent: number, budget: number, projected: number): BudgetHealth {
  if (spent > budget) return "over";
  if (spent >= budget * WARNING_RATIO || projected > budget) return "warning";
  return "ok";
}

/** Sets (or, with null, clears) the monthly budget for one of the user's expense categories. */
export function setBudget(db: Db, userId: string, categoryId: string, cents: number | null): boolean {
  const category = findCategory(db, userId, categoryId);
  if (!category || category.kind !== "expense") return false;

  if (cents === null) {
    db.prepare("DELETE FROM budgets WHERE category_id = ?").run(categoryId);
  } else {
    db.prepare(
      `INSERT INTO budgets (category_id, user_id, amount_cents) VALUES (?, ?, ?)
       ON CONFLICT (category_id) DO UPDATE SET
         amount_cents = excluded.amount_cents,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
    ).run(categoryId, userId, cents);
  }
  return true;
}

/** Every expense category with its budget and spending for `month`. Budgeted lines come first. */
export function budgetLines(db: Db, userId: string, month: string, now = new Date()): BudgetLine[] {
  const { start, end } = monthRange(month);
  const { days, elapsed } = monthProgress(month, now);

  const rows = all<{ categoryId: string; name: string; color: string; budget: number | null; spent: number }>(
    db,
    `SELECT c.id AS categoryId, c.name, c.color, b.amount_cents AS budget,
       COALESCE((SELECT SUM(t.amount_cents) FROM transactions t
                 WHERE t.category_id = c.id AND t.occurred_on >= ? AND t.occurred_on < ?), 0) AS spent
     FROM categories c
     LEFT JOIN budgets b ON b.category_id = c.id
     WHERE c.user_id = ? AND c.kind = 'expense'
     ORDER BY b.amount_cents IS NULL, c.name COLLATE NOCASE`,
    start,
    end,
    userId,
  );

  return rows.map((row) => {
    const projectedCents = elapsed > 0 ? Math.round((row.spent / elapsed) * days) : row.spent;
    return {
      categoryId: row.categoryId,
      name: row.name,
      color: row.color,
      budgetCents: row.budget,
      spentCents: row.spent,
      ratio: row.budget ? row.spent / row.budget : null,
      projectedCents,
      health: row.budget ? budgetHealth(row.spent, row.budget, projectedCents) : null,
    };
  });
}
