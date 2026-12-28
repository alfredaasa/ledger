import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { ImportForm } from "./ImportForm";

export const metadata: Metadata = { title: "Import transactions" };

export default async function ImportPage() {
  await requireUser();

  return (
    <div className="narrow">
      <h1 className="page-title">Import transactions</h1>
      <p className="muted">
        Upload a CSV file with a header row. <code>date</code> (YYYY-MM-DD) and <code>amount</code>{" "}
        are required. <code>type</code> (income or expense), <code>category</code> and{" "}
        <code>description</code> are optional. Without a <code>type</code> column, negative amounts
        are treated as expenses. Categories that don&apos;t exist yet are created for you.
      </p>
      <pre className="code-sample">
        {`date,type,amount,category,description
2026-03-01,expense,42.10,Groceries,Weekly shop
2026-03-02,income,2500.00,Salary,March pay`}
      </pre>
      <ImportForm />
    </div>
  );
}
