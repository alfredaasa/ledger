import type { Metadata } from "next";
import Link from "next/link";
import { BudgetBar } from "@/components/BudgetBar";
import { CategoryChip } from "@/components/CategoryChip";
import { MonthSwitcher } from "@/components/MonthSwitcher";
import { requireUser } from "@/lib/auth/session";
import { budgetLines } from "@/lib/budgets";
import { getDb } from "@/lib/db/connection";
import { currentMonth, isValidMonth, monthProgress } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { param } from "@/lib/url";
import { BudgetForm } from "./BudgetForm";

export const metadata: Metadata = { title: "Budgets" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const healthLabel = { ok: "On track", warning: "Close to limit", over: "Over budget" } as const;

export default async function BudgetsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const monthParam = param((await searchParams).month);
  const month = isValidMonth(monthParam) ? monthParam : currentMonth();
  const lines = budgetLines(getDb(), user.id, month);
  const money = (cents: number) => formatMoney(cents, user.currency);

  const budgeted = lines.filter((l) => l.budgetCents !== null);
  const totalBudget = budgeted.reduce((sum, l) => sum + (l.budgetCents ?? 0), 0);
  const totalSpent = budgeted.reduce((sum, l) => sum + l.spentCents, 0);
  const { days, elapsed } = monthProgress(month);

  return (
    <>
      <div className="page-heading">
        <h1 className="page-title">Budgets</h1>
        <MonthSwitcher month={month} path="/budgets" />
      </div>

      <p className="muted intro">
        Budgets are monthly limits for expense categories and apply to every month. Leave an amount
        empty to remove a budget. Manage the categories themselves on the{" "}
        <Link href="/categories">categories page</Link>.
      </p>

      {budgeted.length > 0 && (
        <section className="panel card budget-overview">
          <div>
            <p className="stat-label">Budgeted spending</p>
            <p className="stat-value">
              {money(totalSpent)} <span className="muted stat-of">of {money(totalBudget)}</span>
            </p>
          </div>
          <p className="muted">
            Day {elapsed} of {days}
          </p>
        </section>
      )}

      <ul className="budget-list">
        {lines.map((line) => (
          <li key={line.categoryId} className="panel budget-row">
            <div className="budget-row-main">
              <div className="budget-row-head">
                <CategoryChip name={line.name} color={line.color} />
                {line.health && (
                  <span className={`badge is-${line.health}`}>{healthLabel[line.health]}</span>
                )}
              </div>

              {line.budgetCents !== null && line.ratio !== null && line.health ? (
                <>
                  <BudgetBar ratio={line.ratio} health={line.health} label={`${line.name} budget`} />
                  <p className="budget-figures muted">
                    <strong>{money(line.spentCents)}</strong> spent of {money(line.budgetCents)}
                    {line.spentCents <= line.budgetCents
                      ? ` · ${money(line.budgetCents - line.spentCents)} left`
                      : ` · ${money(line.spentCents - line.budgetCents)} over`}
                    {elapsed > 0 && elapsed < days && ` · on pace for ${money(line.projectedCents)}`}
                  </p>
                </>
              ) : (
                <p className="budget-figures muted">
                  {line.spentCents > 0 ? `${money(line.spentCents)} spent, no budget set` : "No spending yet"}
                </p>
              )}
            </div>

            <BudgetForm
              key={`${line.categoryId}-${line.budgetCents}`}
              categoryId={line.categoryId}
              categoryName={line.name}
              budgetCents={line.budgetCents}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
