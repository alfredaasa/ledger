import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./auth/password";
import { signSessionToken, verifySessionToken } from "./auth/token";
import { openDatabase } from "./db";
import { createUser, DEFAULT_CATEGORIES, findUserByEmail, findUserById } from "./users";

describe("users", () => {
  it("creates a user with starter categories", () => {
    const db = openDatabase(":memory:");
    const user = createUser(db, { email: "ada@example.com", name: "Ada", passwordHash: "x" });

    expect(user).toMatchObject({ email: "ada@example.com", name: "Ada", currency: "USD" });
    expect(user).not.toHaveProperty("passwordHash");

    const count = db.prepare("SELECT COUNT(*) AS n FROM categories WHERE user_id = ?").get(user.id);
    expect(count?.n).toBe(DEFAULT_CATEGORIES.length);
  });

  it("looks users up by email case-insensitively", () => {
    const db = openDatabase(":memory:");
    const user = createUser(db, { email: "ada@example.com", name: "Ada", passwordHash: "x" });

    expect(findUserByEmail(db, "ADA@example.com")?.id).toBe(user.id);
    expect(findUserById(db, "missing")).toBeUndefined();
  });
});

describe("passwords", () => {
  it("verifies the right password only", async () => {
    const hash = await hashPassword("correct horse");
    expect(await verifyPassword("correct horse", hash)).toBe(true);
    expect(await verifyPassword("wrong horse", hash)).toBe(false);
    expect(await verifyPassword("anything", "garbage")).toBe(false);
  });
});

describe("session tokens", () => {
  it("round-trips a user id and rejects tampering", async () => {
    const token = await signSessionToken("user-1");
    expect(await verifySessionToken(token)).toBe("user-1");
    expect(await verifySessionToken(`${token}x`)).toBeNull();
  });
});
