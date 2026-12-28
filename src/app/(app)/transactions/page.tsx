import type { Metadata } from "next";
import Link from "next/link";
import { CategoryChip } from "@/components/CategoryChip";
import { MonthSwitcher } from "@/components/MonthSwitcher";
import { requireUser } from "@/lib/auth/session";
import { listCategories } from "@/lib/categories";
import { getDb } from "@/lib/db/connection";
import { currentMonth, formatDate, isValidMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { listTransactions } from "@/lib/transactions";
import { param, withQuery } from "@/lib/url";

export const metadata: Metadata = { title: "Transactions" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function TransactionsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const db = getDb();
  const sp = await searchParams;

  const monthParam = param(sp.month);
  const month = isValidMonth(monthParam) ? monthParam : currentMonth();
  const kindParam = param(sp.kind);
  const kind = kindParam === "income" || kindParam === "expense" ? kindParam : undefined;
  const categoryId = param(sp.category) || undefined;
  const search = param(sp.q)?.trim() || undefined;
  const page = Number(param(sp.page)) || 1;

  const categories = listCategories(db, user.id);
  const result = listTransactions(db, user.id, { month, kind, categoryId, search }, page);
  const query = { month: monthParam && month, kind, category: categoryId, q: search };
  const net = result.incomeCents - result.expenseCents;
  const money = (cents: number) => formatMoney(cents, user.currency);
  const filtered = Boolean(kind || categoryId || search);

  return (
    <>
      <div className="page-heading">
        <h1 className="page-title">Transactions</h1>
        <div className="heading-actions">
          <Link href="/transactions/import" className="btn">
            Import
          </Link>
          <a href={`/transactions/export?month=${month}`} className="btn" download>
            Export CSV
          </a>
          <Link href="/transactions/new" className="btn btn-primary">
            + Add transaction
          </Link>
        </div>
      </div>

      <div className="toolbar">
        <MonthSwitcher month={month} path="/transactions" query={query} />

        <form className="filters" action="/transactions">
          {monthParam && <input type="hidden" name="month" value={month} />}
          <label className="visually-hidden" htmlFor="q">
            Search
          </label>
          <input id="q" name="q" className="input" placeholder="Search descriptions" defaultValue={search} />
          <label className="visually-hidden" htmlFor="kind">
            Type
          </label>
          <select id="kind" name="kind" className="select" defaultValue={kind ?? ""}>
            <option value="">All types</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
          </select>
          <label className="visually-hidden" htmlFor="category">
            Category
          </label>
          <select id="category" name="category" className="select" defaultValue={categoryId ?? ""}>
            <option value="">All categories</option>
            <option value="none">Uncategorized</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button type="submit" className="btn">
            Filter
          </button>
          {filtered && (
            <Link href={withQuery("/transactions", { month: monthParam && month })} className="btn btn-ghost">
              Clear
            </Link>
          )}
        </form>
      </div>

      <dl className="totals">
        <div>
          <dt>Income</dt>
          <dd className="amount-income">{money(result.incomeCents)}</dd>
        </div>
        <div>
          <dt>Expenses</dt>
          <dd className="amount-expense">{money(result.expenseCents)}</dd>
        </div>
        <div>
          <dt>Net</dt>
          <dd className={net < 0 ? "amount-expense" : "amount-income"}>{money(net)}</dd>
        </div>
      </dl>

      {result.items.length === 0 ? (
        <div className="empty-state">
          <h2>No transactions{filtered ? " match these filters" : " this month"}</h2>
          <p className="muted">
            <Link href="/transactions/new">Add a transaction</Link> or{" "}
            <Link href="/transactions/import">import a CSV file</Link>.
          </p>
        </div>
      ) : (
        <div className="panel table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Description</th>
                <th scope="col">Category</th>
                <th scope="col" className="num">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((tx) => (
                <tr key={tx.id}>
                  <td className="nowrap muted">{formatDate(tx.occurredOn)}</td>
                  <td>
                    <Link href={`/transactions/${tx.id}/edit`} className="row-link">
                      {tx.description || <span className="muted">No description</span>}
                    </Link>
                  </td>
                  <td>
                    <CategoryChip name={tx.categoryName} color={tx.categoryColor} />
                  </td>
                  <td className={`num nowrap amount-${tx.kind}`}>
                    {tx.kind === "expense" ? "−" : "+"}
                    {money(tx.amountCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {result.pageCount > 1 && (
        <nav className="pagination" aria-label="Pagination">
          {result.page > 1 ? (
            <Link href={withQuery("/transactions", query, { page: result.page - 1 })} className="btn btn-sm">
              ← Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="muted">
            Page {result.page} of {result.pageCount} · {result.total} transactions
          </span>
          {result.page < result.pageCount ? (
            <Link href={withQuery("/transactions", query, { page: result.page + 1 })} className="btn btn-sm">
              Older →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
