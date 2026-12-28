import { listCategories } from "@/lib/categories";
import { openDatabase } from "@/lib/db";
import { createUser } from "@/lib/users";

let counter = 0;

/** A fresh in-memory database with one user (and their default categories). */
export function setup() {
  const db = openDatabase(":memory:");
  counter += 1;
  const user = createUser(db, { email: `user${counter}@example.com`, name: "Test", passwordHash: "x" });
  const categories = listCategories(db, user.id);
  const category = (name: string) => {
    const found = categories.find((c) => c.name === name);
    if (!found) throw new Error(`No category ${name}`);
    return found;
  };
  return { db, user, category };
}
