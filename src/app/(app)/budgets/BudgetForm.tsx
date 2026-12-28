"use client";

import { useActionState } from "react";
import { centsToInput } from "@/lib/money";
import { type BudgetFormState, saveBudget } from "./actions";

interface Props {
  categoryId: string;
  categoryName: string;
  budgetCents: number | null;
}

export function BudgetForm({ categoryId, categoryName, budgetCents }: Props) {
  const [state, formAction, pending] = useActionState<BudgetFormState, FormData>(saveBudget, {});
  const inputId = `budget-${categoryId}`;

  return (
    <form action={formAction} className="budget-form">
      <input type="hidden" name="categoryId" value={categoryId} />
      <label htmlFor={inputId} className="visually-hidden">
        Monthly budget for {categoryName}
      </label>
      <input
        id={inputId}
        name="amount"
        className="input"
        inputMode="decimal"
        placeholder="No budget"
        defaultValue={budgetCents ? centsToInput(budgetCents) : ""}
        aria-invalid={!!state.error}
      />
      <button type="submit" className="btn btn-sm" disabled={pending}>
        {pending ? "…" : "Save"}
      </button>
      {state.error && <p className="error-text">{state.error}</p>}
    </form>
  );
}
