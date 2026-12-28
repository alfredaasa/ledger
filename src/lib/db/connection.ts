import "server-only";
import { type Db, openDatabase } from "./index";

const globalForDb = globalThis as unknown as { ledgerDb?: Db };

/**
 * The app-wide database connection. Cached on `globalThis` so hot reloads in
 * development reuse one connection instead of opening a new one per edit.
 */
export function getDb(): Db {
  if (!globalForDb.ledgerDb) {
    globalForDb.ledgerDb = openDatabase(process.env.DATABASE_PATH ?? "data/ledger.db");
  }
  return globalForDb.ledgerDb;
}
