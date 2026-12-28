import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { listCategories } from "@/lib/categories";
import { getDb } from "@/lib/db/connection";
import { today } from "@/lib/dates";
import { TransactionForm } from "../TransactionForm";

export const metadata: Metadata = { title: "Add transaction" };

export default async function NewTransactionPage() {
  const user = await requireUser();

  return (
    <div className="narrow">
      <h1 className="page-title">Add transaction</h1>
      <TransactionForm categories={listCategories(getDb(), user.id)} defaultDate={today()} />
    </div>
  );
}
