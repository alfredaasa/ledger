import { randomUUID } from "node:crypto";
import { findCategory, type Kind } from "./categories";
import type { Db } from "./db";
import { monthRange } from "./dates";

export interface Transaction {
  id: string;
  kind: Kind;
  amountCents: number;
  description: string;
  occurredOn: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
}

export interface TransactionInput {
  kind: Kind;
  amountCents: number;
  description: string;
  occurredOn: string;
  categoryId: string | null;
}

export interface TransactionFilters {
  month?: string;
  kind?: Kind;
  /** A category id, or "none" for uncategorized transactions. */
  categoryId?: string;
  search?: string;
}

export interface TransactionPage {
  items: Transaction[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  incomeCents: number;
  expenseCents: number;
}

const columns = `
  t.id, t.kind, t.amount_cents AS amountCents, t.description, t.occurred_on AS occurredOn,
  t.category_id AS categoryId, c.name AS categoryName, c.color AS categoryColor`;

export class InvalidCategoryError extends Error {
  constructor() {
    super("Choose a category that matches the transaction type");
  }
}

function buildWhere(userId: string, filters: TransactionFilters) {
  const clauses = ["t.user_id = ?"];
  const params: string[] = [userId];

  if (filters.month) {
    const { start, end } = monthRange(filters.month);
    clauses.push("t.occurred_on >= ? AND t.occurred_on < ?");
    params.push(start, end);
  }
  if (filters.kind) {
    clauses.push("t.kind = ?");
    params.push(filters.kind);
  }
  if (filters.categoryId === "none") {
    clauses.push("t.category_id IS NULL");
  } else if (filters.categoryId) {
    clauses.push("t.category_id = ?");
    params.push(filters.categoryId);
  }
  if (filters.search?.trim()) {
    // Escape LIKE wildcards so a search for "50%" matches literally.
    const term = filters.search.trim().replace(/[\\%_]/g, (ch) => `\\${ch}`);
    clauses.push("t.description LIKE ? ESCAPE '\\'");
    params.push(`%${term}%`);
  }

  return { where: clauses.join(" AND "), params };
}

export function listTransactions(
  db: Db,
  userId: string,
  filters: TransactionFilters = {},
  page = 1,
  pageSize = 25,
): TransactionPage {
  const { where, params } = buildWhere(userId, filters);

  const stats = db
    .prepare(
      `SELECT COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN t.kind = 'income' THEN t.amount_cents END), 0) AS income,
         COALESCE(SUM(CASE WHEN t.kind = 'expense' THEN t.amount_cents END), 0) AS expense
       FROM transactions t WHERE ${where}`,
    )
    .get(...params) as { total: number; income: number; expense: number };

  const pageCount = Math.max(1, Math.ceil(stats.total / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page)), pageCount);

  const items = db
    .prepare(
      `SELECT ${columns} FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE ${where}
       ORDER BY t.occurred_on DESC, t.created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, (current - 1) * pageSize) as unknown as Transaction[];

  return {
    items,
    total: stats.total,
    page: current,
    pageSize,
    pageCount,
    incomeCents: stats.income,
    expenseCents: stats.expense,
  };
}

export function findTransaction(db: Db, userId: string, id: string): Transaction | undefined {
  return db
    .prepare(
      `SELECT ${columns} FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.id = ? AND t.user_id = ?`,
    )
    .get(id, userId) as Transaction | undefined;
}

function assertCategory(db: Db, userId: string, input: TransactionInput) {
  if (!input.categoryId) return;
  const category = findCategory(db, userId, input.categoryId);
  if (!category || category.kind !== input.kind) throw new InvalidCategoryError();
}

export function createTransaction(db: Db, userId: string, input: TransactionInput): Transaction {
  assertCategory(db, userId, input);
  const id = randomUUID();
  db.prepare(
    `INSERT INTO transactions (id, user_id, category_id, kind, amount_cents, description, occurred_on)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    userId,
    input.categoryId,
    input.kind,
    input.amountCents,
    input.description,
    input.occurredOn,
  );
  return findTransaction(db, userId, id)!;
}

export function updateTransaction(
  db: Db,
  userId: string,
  id: string,
  input: TransactionInput,
): Transaction | undefined {
  assertCategory(db, userId, input);
  const result = db
    .prepare(
      `UPDATE transactions
       SET category_id = ?, kind = ?, amount_cents = ?, description = ?, occurred_on = ?
       WHERE id = ? AND user_id = ?`,
    )
    .run(
      input.categoryId,
      input.kind,
      input.amountCents,
      input.description,
      input.occurredOn,
      id,
      userId,
    );
  return result.changes > 0 ? findTransaction(db, userId, id) : undefined;
}

export function deleteTransaction(db: Db, userId: string, id: string): boolean {
  return (
    db.prepare("DELETE FROM transactions WHERE id = ? AND user_id = ?").run(id, userId).changes > 0
  );
}
