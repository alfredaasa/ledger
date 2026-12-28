"use client";

import Link from "next/link";
import { useActionState } from "react";
import { importCsv, type ImportState } from "./actions";

export function ImportForm() {
  const [state, formAction, pending] = useActionState<ImportState, FormData>(importCsv, {});
  const result = state.result;

  return (
    <>
      <form action={formAction} className="panel import-form">
        <div className="field">
          <label htmlFor="file">CSV file</label>
          <input id="file" name="file" type="file" accept=".csv,text/csv" required />
        </div>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Importing…" : "Import"}
        </button>
        {state.error && (
          <p className="error-text" role="alert">
            {state.error}
          </p>
        )}
      </form>

      {result && (
        <section className="panel card import-result" aria-live="polite">
          <h2 className="card-title">
            Imported {result.imported} transaction{result.imported === 1 ? "" : "s"}
          </h2>
          {result.createdCategories.length > 0 && (
            <p>New categories created: {result.createdCategories.join(", ")}</p>
          )}
          {result.errors.length > 0 && (
            <>
              <p className="error-text">
                {result.errors.length} row{result.errors.length === 1 ? " was" : "s were"} skipped:
              </p>
              <ul className="import-errors">
                {result.errors.slice(0, 50).map((e) => (
                  <li key={`${e.line}-${e.message}`}>
                    Line {e.line}: {e.message}
                  </li>
                ))}
              </ul>
            </>
          )}
          {result.imported > 0 && <Link href="/transactions">View transactions →</Link>}
        </section>
      )}
    </>
  );
}
