import { describe, expect, it } from "vitest";
import { all, get, migrate, openDatabase, transaction } from "./index";
import { migrations } from "./migrations";

function seedUser(db: ReturnType<typeof openDatabase>) {
  db.exec(`
    INSERT INTO users (id, email, name, password_hash) VALUES ('u1', 'a@b.co', 'A', 'x');
    INSERT INTO categories (id, user_id, name, kind, color) VALUES ('c1', 'u1', 'Food', 'expense', '#000');
  `);
}

describe("database", () => {
  it("applies every migration exactly once", () => {
    const db = openDatabase(":memory:");
    migrate(db);

    const ids = db.prepare("SELECT id FROM schema_migrations").all().map((r) => Number(r.id));
    expect(ids).toEqual(migrations.map((m) => m.id));
  });

  it("rejects non-positive amounts and unknown kinds", () => {
    const db = openDatabase(":memory:");
    seedUser(db);
    const insert = db.prepare(
      "INSERT INTO transactions (id, user_id, kind, amount_cents, occurred_on) VALUES (?, 'u1', ?, ?, '2026-01-01')",
    );

    expect(() => insert.run("t1", "expense", 0)).toThrow(/CHECK/);
    expect(() => insert.run("t2", "refund", 100)).toThrow(/CHECK/);
    expect(() => insert.run("t3", "expense", 100)).not.toThrow();
  });

  it("enforces unique category names per user and kind, ignoring case", () => {
    const db = openDatabase(":memory:");
    seedUser(db);
    const insert = db.prepare(
      "INSERT INTO categories (id, user_id, name, kind, color) VALUES (?, 'u1', ?, ?, '#000')",
    );

    expect(() => insert.run("c2", "FOOD", "expense")).toThrow(/UNIQUE/);
    expect(() => insert.run("c3", "Food", "income")).not.toThrow();
  });

  it("un-categorizes transactions when their category is deleted", () => {
    const db = openDatabase(":memory:");
    seedUser(db);
    db.exec(`
      INSERT INTO transactions (id, user_id, category_id, kind, amount_cents, occurred_on)
      VALUES ('t1', 'u1', 'c1', 'expense', 500, '2026-01-01');
      INSERT INTO budgets (category_id, user_id, amount_cents) VALUES ('c1', 'u1', 10000);
    `);

    db.prepare("DELETE FROM categories WHERE id = 'c1'").run();

    expect(db.prepare("SELECT category_id FROM transactions").get()?.category_id).toBeNull();
    expect(db.prepare("SELECT COUNT(*) AS n FROM budgets").get()?.n).toBe(0);
  });

  it("returns plain objects that can cross the server/client boundary", () => {
    const db = openDatabase(":memory:");
    seedUser(db);

    const rows = all<{ name: string }>(db, "SELECT name FROM categories");
    const row = get<{ name: string }>(db, "SELECT name FROM categories WHERE id = ?", "c1");

    expect(Object.getPrototypeOf(rows[0])).toBe(Object.prototype);
    expect(Object.getPrototypeOf(row)).toBe(Object.prototype);
    expect(get(db, "SELECT name FROM categories WHERE id = ?", "missing")).toBeUndefined();
  });

  it("rolls back failed transactions", () => {
    const db = openDatabase(":memory:");
    expect(() =>
      transaction(db, () => {
        db.exec("INSERT INTO users (id, email, name, password_hash) VALUES ('u1', 'a@b.co', 'A', 'x')");
        throw new Error("boom");
      }),
    ).toThrow("boom");
    expect(db.prepare("SELECT COUNT(*) AS n FROM users").get()?.n).toBe(0);
  });
});
