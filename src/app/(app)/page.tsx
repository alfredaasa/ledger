import Link from "next/link";
import { CategoryChip } from "@/components/CategoryChip";
import { CategoryDonut } from "@/components/charts/CategoryDonut";
import { TrendChart } from "@/components/charts/TrendChart";
import { MonthSwitcher } from "@/components/MonthSwitcher";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/connection";
import { currentMonth, formatDate, isValidMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { monthlyTrend, monthSummary, spendingByCategory } from "@/lib/reports";
import { listTransactions } from "@/lib/transactions";
import { param } from "@/lib/url";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 0 });

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const db = getDb();
  const monthParam = param((await searchParams).month);
  const month = isValidMonth(monthParam) ? monthParam : currentMonth();

  const summary = monthSummary(db, user.id, month);
  const spending = spendingByCategory(db, user.id, month);
  const trend = monthlyTrend(db, user.id, month);
  const recent = listTransactions(db, user.id, { month }, 1, 6).items;
  const money = (cents: number) => formatMoney(cents, user.currency);

  return (
    <>
      <div className="page-heading">
        <h1 className="page-title">Dashboard</h1>
        <MonthSwitcher month={month} path="/" />
      </div>

      <section className="stats" aria-label="Month summary">
        <Stat label="Income" value={money(summary.incomeCents)} tone="income" />
        <Stat label="Expenses" value={money(summary.expenseCents)} tone="expense" />
        <Stat
          label="Net"
          value={money(summary.netCents)}
          tone={summary.netCents < 0 ? "expense" : "income"}
        />
        <Stat
          label="Savings rate"
          value={summary.savingsRate === null ? "—" : percent.format(summary.savingsRate)}
          hint={`${summary.transactionCount} transactions`}
        />
      </section>

      <div className="dashboard-grid">
        <section className="panel card">
          <h2 className="card-title">Last 6 months</h2>
          <TrendChart data={trend} currency={user.currency} />
        </section>

        <section className="panel card">
          <h2 className="card-title">Spending by category</h2>
          {spending.length === 0 ? (
            <p className="muted">No expenses this month.</p>
          ) : (
            <>
              <CategoryDonut data={spending} currency={user.currency} />
              <ul className="breakdown">
                {spending.map((row) => (
                  <li key={row.categoryId ?? "none"}>
                    <CategoryChip name={row.name} color={row.color} />
                    <span className="muted">{percent.format(row.share)}</span>
                    <span className="breakdown-amount">{money(row.cents)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="panel card span-full">
          <div className="card-heading">
            <h2 className="card-title">Recent transactions</h2>
            <Link href={`/transactions?month=${month}`} className="btn btn-sm">
              View all
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="muted">
              Nothing recorded yet. <Link href="/transactions/new">Add your first transaction</Link>.
            </p>
          ) : (
            <ul className="recent">
              {recent.map((tx) => (
                <li key={tx.id}>
                  <span className="muted nowrap">{formatDate(tx.occurredOn)}</span>
                  <Link href={`/transactions/${tx.id}/edit`} className="row-link recent-desc">
                    {tx.description || "No description"}
                  </Link>
                  <CategoryChip name={tx.categoryName} color={tx.categoryColor} />
                  <span className={`breakdown-amount amount-${tx.kind}`}>
                    {tx.kind === "expense" ? "−" : "+"}
                    {money(tx.amountCents)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function Stat({
  label,
  value,
  tone,
  hint,
}: {
  label: string;
  value: string;
  tone?: "income" | "expense";
  hint?: string;
}) {
  return (
    <div className="panel stat">
      <p className="stat-label">{label}</p>
      <p className={`stat-value ${tone ? `amount-${tone}` : ""}`}>{value}</p>
      {hint && <p className="stat-hint muted">{hint}</p>}
    </div>
  );
}
