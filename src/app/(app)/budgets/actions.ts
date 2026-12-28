"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { setBudget } from "@/lib/budgets";
import { getDb } from "@/lib/db/connection";
import { parseAmount } from "@/lib/money";

export interface BudgetFormState {
  error?: string;
  saved?: boolean;
}

export async function saveBudget(_prev: BudgetFormState, formData: FormData): Promise<BudgetFormState> {
  const user = await requireUser();
  const categoryId = String(formData.get("categoryId") ?? "");
  const raw = String(formData.get("amount") ?? "").trim();

  let cents: number | null = null;
  if (raw !== "") {
    cents = parseAmount(raw);
    if (cents === null) return { error: "Enter a positive amount" };
  }

  if (!setBudget(getDb(), user.id, categoryId, cents)) {
    return { error: "Category not found" };
  }

  revalidatePath("/", "layout");
  return { saved: true };
}
