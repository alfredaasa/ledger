import type { BudgetHealth } from "@/lib/budgets";

interface Props {
  ratio: number;
  health: BudgetHealth;
  label: string;
}

/** A progress bar that turns amber near the limit and red once over it. */
export function BudgetBar({ ratio, health, label }: Props) {
  const percent = Math.round(ratio * 100);
  return (
    <div
      className={`budget-bar is-${health}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(percent, 100)}
      aria-valuetext={`${percent}% of budget used`}
    >
      <span style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  );
}
