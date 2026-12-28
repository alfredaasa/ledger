import { all, type Db, get } from "./db";
import { monthRange, shiftMonth } from "./dates";

export interface MonthSummary {
  incomeCents: number;
  expenseCents: number;
  netCents: number;
  transactionCount: number;
  /** Share of income kept, 0–1, or null when there was no income. */
  savingsRate: number | null;
}

export interface CategorySpend {
  categoryId: string | null;
  name: string;
  color: string;
  cents: number;
  share: number;
}

export interface TrendPoint {
  month: string;
  incomeCents: number;
  expenseCents: number;
}

export function monthSummary(db: Db, userId: string, month: string): MonthSummary {
  const { start, end } = monthRange(month);
  const row = get<{ income: number; expense: number; count: number }>(
    db,
    `SELECT
       COALESCE(SUM(CASE WHEN kind = 'income' THEN amount_cents END), 0) AS income,
       COALESCE(SUM(CASE WHEN kind = 'expense' THEN amount_cents END), 0) AS expense,
       COUNT(*) AS count
     FROM transactions
     WHERE user_id = ? AND occurred_on >= ? AND occurred_on < ?`,
    userId,
    start,
    end,
  )!;

  const netCents = row.income - row.expense;
  return {
    incomeCents: row.income,
    expenseCents: row.expense,
    netCents,
    transactionCount: row.count,
    savingsRate: row.income > 0 ? netCents / row.income : null,
  };
}

/** Expenses for the month grouped by category, largest first. */
export function spendingByCategory(db: Db, userId: string, month: string): CategorySpend[] {
  const { start, end } = monthRange(month);
  const rows = all<{ categoryId: string | null; name: string | null; color: string | null; cents: number }>(
    db,
    `SELECT t.category_id AS categoryId, c.name AS name, c.color AS color, SUM(t.amount_cents) AS cents
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.user_id = ? AND t.kind = 'expense' AND t.occurred_on >= ? AND t.occurred_on < ?
     GROUP BY t.category_id
     ORDER BY cents DESC`,
    userId,
    start,
    end,
  );

  const total = rows.reduce((sum, row) => sum + row.cents, 0);
  return rows.map((row) => ({
    categoryId: row.categoryId,
    name: row.name ?? "Uncategorized",
    color: row.color ?? "#94a3b8",
    cents: row.cents,
    share: total > 0 ? row.cents / total : 0,
  }));
}

/** Income and expenses for the `count` months ending at `endMonth`, oldest first. */
export function monthlyTrend(db: Db, userId: string, endMonth: string, count = 6): TrendPoint[] {
  const startMonth = shiftMonth(endMonth, -(count - 1));
  const rows = all<{ month: string; income: number; expense: number }>(
    db,
    `SELECT substr(occurred_on, 1, 7) AS month,
       COALESCE(SUM(CASE WHEN kind = 'income' THEN amount_cents END), 0) AS income,
       COALESCE(SUM(CASE WHEN kind = 'expense' THEN amount_cents END), 0) AS expense
     FROM transactions
     WHERE user_id = ? AND occurred_on >= ? AND occurred_on < ?
     GROUP BY month`,
    userId,
    monthRange(startMonth).start,
    monthRange(endMonth).end,
  );

  const byMonth = new Map(rows.map((row) => [row.month, row]));
  return Array.from({ length: count }, (_, i) => {
    const month = shiftMonth(startMonth, i);
    const row = byMonth.get(month);
    return { month, incomeCents: row?.income ?? 0, expenseCents: row?.expense ?? 0 };
  });
}
