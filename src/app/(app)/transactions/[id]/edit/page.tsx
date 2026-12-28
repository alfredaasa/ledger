import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { listCategories } from "@/lib/categories";
import { getDb } from "@/lib/db/connection";
import { today } from "@/lib/dates";
import { findTransaction } from "@/lib/transactions";
import { removeTransaction } from "../../actions";
import { TransactionForm } from "../../TransactionForm";

export const metadata: Metadata = { title: "Edit transaction" };

export default async function EditTransactionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const db = getDb();
  const transaction = findTransaction(db, user.id, id);
  if (!transaction) notFound();

  const returnTo = `/transactions?month=${transaction.occurredOn.slice(0, 7)}`;

  return (
    <div className="narrow">
      <div className="page-heading">
        <h1 className="page-title">Edit transaction</h1>
        <form action={removeTransaction.bind(null, transaction.id, returnTo)}>
          <button type="submit" className="btn btn-ghost btn-danger">
            Delete
          </button>
        </form>
      </div>
      <TransactionForm
        categories={listCategories(db, user.id)}
        transaction={transaction}
        defaultDate={today()}
      />
    </div>
  );
}
