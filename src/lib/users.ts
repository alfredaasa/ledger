import { randomUUID } from "node:crypto";
import { type Db, transaction } from "./db";

export interface User {
  id: string;
  email: string;
  name: string;
  currency: string;
  createdAt: string;
}

interface UserRow extends User {
  passwordHash: string;
}

const userColumns = `id, email, name, currency, password_hash AS passwordHash, created_at AS createdAt`;

export const DEFAULT_CATEGORIES: { name: string; kind: "income" | "expense"; color: string }[] = [
  { name: "Housing", kind: "expense", color: "#6366f1" },
  { name: "Groceries", kind: "expense", color: "#16a34a" },
  { name: "Dining", kind: "expense", color: "#ea580c" },
  { name: "Transport", kind: "expense", color: "#0891b2" },
  { name: "Utilities", kind: "expense", color: "#ca8a04" },
  { name: "Entertainment", kind: "expense", color: "#db2777" },
  { name: "Health", kind: "expense", color: "#dc2626" },
  { name: "Shopping", kind: "expense", color: "#9333ea" },
  { name: "Other", kind: "expense", color: "#64748b" },
  { name: "Salary", kind: "income", color: "#15803d" },
  { name: "Freelance", kind: "income", color: "#0d9488" },
  { name: "Other income", kind: "income", color: "#4d7c0f" },
];

export function findUserByEmail(db: Db, email: string): UserRow | undefined {
  return db.prepare(`SELECT ${userColumns} FROM users WHERE email = ?`).get(email) as
    | UserRow
    | undefined;
}

export function findUserById(db: Db, id: string): User | undefined {
  const row = db.prepare(`SELECT ${userColumns} FROM users WHERE id = ?`).get(id) as
    | UserRow
    | undefined;
  if (!row) return undefined;
  const { passwordHash: _passwordHash, ...user } = row;
  return user;
}

/** Creates a user along with a starter set of categories. */
export function createUser(
  db: Db,
  input: { email: string; name: string; passwordHash: string },
): User {
  const id = randomUUID();
  transaction(db, () => {
    db.prepare("INSERT INTO users (id, email, name, password_hash) VALUES (?, ?, ?, ?)").run(
      id,
      input.email,
      input.name,
      input.passwordHash,
    );
    const insertCategory = db.prepare(
      "INSERT INTO categories (id, user_id, name, kind, color) VALUES (?, ?, ?, ?, ?)",
    );
    for (const category of DEFAULT_CATEGORIES) {
      insertCategory.run(randomUUID(), id, category.name, category.kind, category.color);
    }
  });
  return findUserById(db, id)!;
}
