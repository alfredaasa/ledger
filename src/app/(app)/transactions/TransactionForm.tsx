"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { Category, Kind } from "@/lib/categories";
import { centsToInput } from "@/lib/money";
import type { Transaction } from "@/lib/transactions";
import { saveTransaction, type TransactionFormState } from "./actions";

interface Props {
  categories: Category[];
  transaction?: Transaction;
  defaultDate: string;
}

export function TransactionForm({ categories, transaction, defaultDate }: Props) {
  const [kind, setKind] = useState<Kind>(transaction?.kind ?? "expense");
  const [state, formAction, pending] = useActionState<TransactionFormState, FormData>(
    saveTransaction,
    {},
  );
  const errors = state.errors ?? {};
  const options = categories.filter((c) => c.kind === kind);

  return (
    <form action={formAction} className="panel form-grid">
      {transaction && <input type="hidden" name="id" value={transaction.id} />}
      <fieldset className="kind-toggle">
        <legend className="visually-hidden">Type</legend>
        {(["expense", "income"] as const).map((value) => (
          <label key={value} className={`kind-option ${kind === value ? `is-${value}` : ""}`}>
            <input
              type="radio"
              name="kind"
              value={value}
              checked={kind === value}
              onChange={() => setKind(value)}
            />
            {value === "expense" ? "Expense" : "Income"}
          </label>
        ))}
      </fieldset>

      <div className="field">
        <label htmlFor="amount">Amount</label>
        <input
          id="amount"
          name="amount"
          className="input"
          inputMode="decimal"
          placeholder="0.00"
          required
          defaultValue={transaction ? centsToInput(transaction.amountCents) : ""}
          aria-invalid={!!errors.amount}
          aria-describedby={errors.amount ? "amount-error" : undefined}
        />
        {errors.amount && (
          <p id="amount-error" className="error-text">
            {errors.amount}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor="occurredOn">Date</label>
        <input
          id="occurredOn"
          name="occurredOn"
          type="date"
          className="input"
          required
          defaultValue={transaction?.occurredOn ?? defaultDate}
        />
        {errors.occurredOn && <p className="error-text">{errors.occurredOn}</p>}
      </div>

      <div className="field">
        <label htmlFor="categoryId">Category</label>
        <select
          id="categoryId"
          name="categoryId"
          className="select"
          key={kind}
          defaultValue={transaction?.kind === kind ? (transaction.categoryId ?? "") : ""}
        >
          <option value="">Uncategorized</option>
          {options.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        {errors.categoryId && <p className="error-text">{errors.categoryId}</p>}
      </div>

      <div className="field span-2">
        <label htmlFor="description">Description</label>
        <input
          id="description"
          name="description"
          className="input"
          maxLength={200}
          placeholder="e.g. Weekly groceries"
          defaultValue={transaction?.description ?? ""}
        />
        {errors.description && <p className="error-text">{errors.description}</p>}
      </div>

      {errors.form && (
        <p className="error-text span-2" role="alert">
          {errors.form}
        </p>
      )}

      <div className="form-actions span-2">
        <Link href="/transactions" className="btn btn-ghost">
          Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : transaction ? "Save changes" : "Add transaction"}
        </button>
      </div>
    </form>
  );
}
