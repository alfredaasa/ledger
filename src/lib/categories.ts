import { randomUUID } from "node:crypto";
import type { Db } from "./db";

export type Kind = "income" | "expense";

export interface Category {
  id: string;
  name: string;
  kind: Kind;
  color: string;
}

const columns = "id, name, kind, color";

export function listCategories(db: Db, userId: string, kind?: Kind): Category[] {
  const sql = kind
    ? `SELECT ${columns} FROM categories WHERE user_id = ? AND kind = ? ORDER BY name COLLATE NOCASE`
    : `SELECT ${columns} FROM categories WHERE user_id = ? ORDER BY kind DESC, name COLLATE NOCASE`;
  const params = kind ? [userId, kind] : [userId];
  return db.prepare(sql).all(...params) as unknown as Category[];
}

export function findCategory(db: Db, userId: string, id: string): Category | undefined {
  return db
    .prepare(`SELECT ${columns} FROM categories WHERE id = ? AND user_id = ?`)
    .get(id, userId) as Category | undefined;
}

export class DuplicateCategoryError extends Error {
  constructor(name: string) {
    super(`A category named "${name}" already exists`);
  }
}

function isUniqueViolation(error: unknown) {
  return error instanceof Error && /UNIQUE constraint failed/.test(error.message);
}

export function createCategory(
  db: Db,
  userId: string,
  input: { name: string; kind: Kind; color: string },
): Category {
  const id = randomUUID();
  try {
    db.prepare("INSERT INTO categories (id, user_id, name, kind, color) VALUES (?, ?, ?, ?, ?)").run(
      id,
      userId,
      input.name,
      input.kind,
      input.color,
    );
  } catch (error) {
    if (isUniqueViolation(error)) throw new DuplicateCategoryError(input.name);
    throw error;
  }
  return findCategory(db, userId, id)!;
}

export function updateCategory(
  db: Db,
  userId: string,
  id: string,
  input: { name: string; color: string },
): Category | undefined {
  try {
    const result = db
      .prepare("UPDATE categories SET name = ?, color = ? WHERE id = ? AND user_id = ?")
      .run(input.name, input.color, id, userId);
    if (result.changes === 0) return undefined;
  } catch (error) {
    if (isUniqueViolation(error)) throw new DuplicateCategoryError(input.name);
    throw error;
  }
  return findCategory(db, userId, id);
}

/** Deletes a category. Its transactions become uncategorized; its budget is removed. */
export function deleteCategory(db: Db, userId: string, id: string): boolean {
  return db.prepare("DELETE FROM categories WHERE id = ? AND user_id = ?").run(id, userId).changes > 0;
}
