import { randomUUID } from "node:crypto";
import { type Kind, listCategories } from "./categories";
import { parseCsv, toCsv } from "./csv";
import { all, type Db, transaction } from "./db";
import { monthRange } from "./dates";
import { centsToInput, parseAmount } from "./money";

export const CSV_HEADERS = ["date", "type", "amount", "category", "description"] as const;
export const MAX_IMPORT_ROWS = 5000;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const NEW_CATEGORY_COLOR = "#64748b";

export interface ImportResult {
  imported: number;
  createdCategories: string[];
  errors: { line: number; message: string }[];
}

function isRealDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/**
 * Imports transactions from CSV with the columns date, type, amount, category,
 * description (any order, case-insensitive; type, category and description are
 * optional). Without a type column, negative amounts are expenses. Unknown
 * categories are created. Invalid rows are skipped and reported; valid rows are
 * inserted in a single transaction.
 */
export function importTransactions(db: Db, userId: string, csvText: string): ImportResult {
  const result: ImportResult = { imported: 0, createdCategories: [], errors: [] };
  const rows = parseCsv(csvText);

  if (rows.length === 0) {
    result.errors.push({ line: 1, message: "The file is empty" });
    return result;
  }

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name);
  const [iDate, iType, iAmount, iCategory, iDescription] = CSV_HEADERS.map(col);

  if (iDate === -1 || iAmount === -1) {
    result.errors.push({ line: 1, message: 'The header row must include "date" and "amount" columns' });
    return result;
  }

  const body = rows.slice(1);
  if (body.length > MAX_IMPORT_ROWS) {
    result.errors.push({ line: 1, message: `Files are limited to ${MAX_IMPORT_ROWS} rows` });
    return result;
  }

  const categories = new Map(
    listCategories(db, userId).map((c) => [`${c.kind}:${c.name.toLowerCase()}`, c.id]),
  );

  transaction(db, () => {
    const insertTx = db.prepare(
      `INSERT INTO transactions (id, user_id, category_id, kind, amount_cents, description, occurred_on)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    const insertCategory = db.prepare(
      "INSERT INTO categories (id, user_id, name, kind, color) VALUES (?, ?, ?, ?, ?)",
    );

    body.forEach((cells, index) => {
      const line = index + 2;
      const cell = (i: number) => (i === -1 ? "" : (cells[i] ?? "").trim());

      const date = cell(iDate);
      if (!isRealDate(date)) {
        result.errors.push({ line, message: `Invalid date "${date}" (use YYYY-MM-DD)` });
        return;
      }

      let rawAmount = cell(iAmount);
      const negative = rawAmount.startsWith("-");
      if (negative) rawAmount = rawAmount.slice(1);
      const amountCents = parseAmount(rawAmount);
      if (amountCents === null) {
        result.errors.push({ line, message: `Invalid amount "${cell(iAmount)}"` });
        return;
      }

      const typeValue = cell(iType).toLowerCase();
      let kind: Kind;
      if (typeValue === "income" || typeValue === "expense") kind = typeValue;
      else if (typeValue === "") kind = negative ? "expense" : iType === -1 ? "income" : "expense";
      else {
        result.errors.push({ line, message: `Invalid type "${cell(iType)}" (use income or expense)` });
        return;
      }

      const categoryName = cell(iCategory).slice(0, 40);
      let categoryId: string | null = null;
      if (categoryName) {
        const key = `${kind}:${categoryName.toLowerCase()}`;
        categoryId = categories.get(key) ?? null;
        if (!categoryId) {
          categoryId = randomUUID();
          insertCategory.run(categoryId, userId, categoryName, kind, NEW_CATEGORY_COLOR);
          categories.set(key, categoryId);
          result.createdCategories.push(categoryName);
        }
      }

      insertTx.run(randomUUID(), userId, categoryId, kind, amountCents, cell(iDescription).slice(0, 200), date);
      result.imported += 1;
    });
  });

  return result;
}

/** Exports the user's transactions (optionally one month) as CSV, oldest first. */
export function exportTransactions(db: Db, userId: string, month?: string): string {
  const range = month ? monthRange(month) : { start: "0000-01-01", end: "9999-12-31" };
  const rows = all<{ date: string; kind: Kind; cents: number; category: string | null; description: string }>(
    db,
    `SELECT t.occurred_on AS date, t.kind, t.amount_cents AS cents,
       c.name AS category, t.description
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.user_id = ? AND t.occurred_on >= ? AND t.occurred_on < ?
     ORDER BY t.occurred_on, t.created_at`,
    userId,
    range.start,
    range.end,
  );

  return toCsv([
    [...CSV_HEADERS],
    ...rows.map((r) => [r.date, r.kind, centsToInput(r.cents), r.category ?? "", r.description]),
  ]);
}
