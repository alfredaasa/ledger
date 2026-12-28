export interface Migration {
  id: number;
  name: string;
  sql: string;
}

const now = "(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))";

/** Ordered schema migrations. Never edit one that has shipped — append a new one. */
export const migrations: Migration[] = [
  {
    id: 1,
    name: "initial_schema",
    sql: `
      CREATE TABLE users (
        id            TEXT PRIMARY KEY,
        email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
        name          TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        currency      TEXT NOT NULL DEFAULT 'USD',
        created_at    TEXT NOT NULL DEFAULT ${now}
      );

      CREATE TABLE categories (
        id         TEXT PRIMARY KEY,
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name       TEXT NOT NULL,
        kind       TEXT NOT NULL CHECK (kind IN ('income', 'expense')),
        color      TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT ${now},
        UNIQUE (user_id, kind, name COLLATE NOCASE)
      );

      CREATE TABLE transactions (
        id           TEXT PRIMARY KEY,
        user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        category_id  TEXT REFERENCES categories(id) ON DELETE SET NULL,
        kind         TEXT NOT NULL CHECK (kind IN ('income', 'expense')),
        amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
        description  TEXT NOT NULL DEFAULT '',
        occurred_on  TEXT NOT NULL,
        created_at   TEXT NOT NULL DEFAULT ${now}
      );
      CREATE INDEX idx_transactions_user_date ON transactions(user_id, occurred_on DESC);
      CREATE INDEX idx_transactions_category ON transactions(category_id);

      -- A recurring monthly spending limit for an expense category.
      CREATE TABLE budgets (
        category_id  TEXT PRIMARY KEY REFERENCES categories(id) ON DELETE CASCADE,
        user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
        updated_at   TEXT NOT NULL DEFAULT ${now}
      );
    `,
  },
];
