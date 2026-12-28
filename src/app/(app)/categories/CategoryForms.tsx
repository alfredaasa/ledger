"use client";

import { useActionState, useEffect, useRef } from "react";
import type { Category } from "@/lib/categories";
import { addCategory, type CategoryFormState, editCategory, removeCategory } from "./actions";

const PALETTE = ["#6366f1"];

export function AddCategoryForm() {
  const [state, formAction, pending] = useActionState<CategoryFormState, FormData>(addCategory, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="panel category-add">
      <div className="field">
        <label htmlFor="new-name">Name</label>
        <input id="new-name" name="name" className="input" required maxLength={40} />
      </div>
      <div className="field">
        <label htmlFor="new-kind">Type</label>
        <select id="new-kind" name="kind" className="select" defaultValue="expense">
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="new-color">Color</label>
        <input
          id="new-color"
          name="color"
          type="color"
          className="color-input"
          defaultValue={PALETTE[0]}
        />
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        Add category
      </button>
      {state.errors && (
        <p className="error-text category-add-error" role="alert">
          {Object.values(state.errors)[0]}
        </p>
      )}
    </form>
  );
}

export function CategoryRow({ category }: { category: Category }) {
  const [state, formAction, pending] = useActionState<CategoryFormState, FormData>(editCategory, {});

  return (
    <li className="category-row">
      <form action={formAction} className="category-edit">
        <input type="hidden" name="id" value={category.id} />
        <label className="visually-hidden" htmlFor={`color-${category.id}`}>
          Color for {category.name}
        </label>
        <input
          id={`color-${category.id}`}
          name="color"
          type="color"
          className="color-input"
          defaultValue={category.color}
        />
        <label className="visually-hidden" htmlFor={`name-${category.id}`}>
          Name
        </label>
        <input
          id={`name-${category.id}`}
          name="name"
          className="input"
          defaultValue={category.name}
          required
          maxLength={40}
        />
        <button type="submit" className="btn btn-sm" disabled={pending}>
          Save
        </button>
      </form>
      <form
        action={removeCategory}
        onSubmit={(event) => {
          if (!window.confirm(`Delete "${category.name}"? Its transactions will become uncategorized.`)) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="id" value={category.id} />
        <button type="submit" className="btn btn-sm btn-ghost btn-danger" aria-label={`Delete ${category.name}`}>
          Delete
        </button>
      </form>
      {state.errors && <p className="error-text category-row-error">{Object.values(state.errors)[0]}</p>}
    </li>
  );
}
