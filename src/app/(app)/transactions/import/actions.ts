"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/connection";
import { type ImportResult, importTransactions } from "@/lib/import-export";

const MAX_BYTES = 1024 * 1024; // 1 MB

export type ImportState = { result?: ImportResult; error?: string };

export async function importCsv(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const user = await requireUser();
  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a CSV file to import" };
  }
  if (file.size > MAX_BYTES) {
    return { error: "Files must be 1 MB or smaller" };
  }

  const result = importTransactions(getDb(), user.id, await file.text());
  if (result.imported > 0) revalidatePath("/", "layout");
  return { result };
}
