"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import {
  createCategory,
  deleteCategory,
  DuplicateCategoryError,
  findCategory,
  updateCategory,
} from "@/lib/categories";
import { getDb } from "@/lib/db/connection";
import { categoryFormSchema, fieldErrors } from "@/lib/validation";

export interface CategoryFormState {
  errors?: Record<string, string>;
  ok?: boolean;
}

export async function addCategory(_prev: CategoryFormState, formData: FormData): Promise<CategoryFormState> {
  const user = await requireUser();
  const parsed = categoryFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  try {
    createCategory(getDb(), user.id, parsed.data);
  } catch (error) {
    if (error instanceof DuplicateCategoryError) return { errors: { name: error.message } };
    throw error;
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function editCategory(_prev: CategoryFormState, formData: FormData): Promise<CategoryFormState> {
  const user = await requireUser();
  const db = getDb();
  const id = String(formData.get("id") ?? "");
  const existing = findCategory(db, user.id, id);
  if (!existing) return { errors: { form: "Category not found" } };

  const parsed = categoryFormSchema.safeParse({ ...Object.fromEntries(formData), kind: existing.kind });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  try {
    updateCategory(db, user.id, id, parsed.data);
  } catch (error) {
    if (error instanceof DuplicateCategoryError) return { errors: { name: error.message } };
    throw error;
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeCategory(formData: FormData): Promise<void> {
  const user = await requireUser();
  deleteCategory(getDb(), user.id, String(formData.get("id") ?? ""));
  revalidatePath("/", "layout");
}
