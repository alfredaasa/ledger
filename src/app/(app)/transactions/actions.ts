"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/connection";
import {
  createTransaction,
  deleteTransaction,
  InvalidCategoryError,
  updateTransaction,
} from "@/lib/transactions";
import { fieldErrors, transactionFormSchema } from "@/lib/validation";

export interface TransactionFormState {
  errors?: Record<string, string>;
}

function parse(formData: FormData) {
  return transactionFormSchema.safeParse(Object.fromEntries(formData));
}

function done(occurredOn: string): never {
  revalidatePath("/", "layout");
  redirect(`/transactions?month=${occurredOn.slice(0, 7)}`);
}

export async function saveTransaction(
  _prev: TransactionFormState,
  formData: FormData,
): Promise<TransactionFormState> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  formData.delete("id");
  const parsed = parse(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  try {
    if (id) {
      const updated = updateTransaction(getDb(), user.id, id, parsed.data);
      if (!updated) return { errors: { form: "This transaction no longer exists" } };
    } else {
      createTransaction(getDb(), user.id, parsed.data);
    }
  } catch (error) {
    if (error instanceof InvalidCategoryError) return { errors: { categoryId: error.message } };
    throw error;
  }

  done(parsed.data.occurredOn);
}

export async function removeTransaction(id: string, returnTo: string): Promise<void> {
  const user = await requireUser();
  deleteTransaction(getDb(), user.id, id);
  revalidatePath("/", "layout");
  // Only allow redirects back into the transactions list.
  redirect(returnTo.startsWith("/transactions") ? returnTo : "/transactions");
}
