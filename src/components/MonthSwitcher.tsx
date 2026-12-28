import Link from "next/link";
import { currentMonth, formatMonth, shiftMonth } from "@/lib/dates";
import { type QueryValues, withQuery } from "@/lib/url";

interface Props {
  month: string;
  path: string;
  query?: QueryValues;
}

/** "‹ March 2026 ›" navigation that keeps the rest of the query string. */
export function MonthSwitcher({ month, path, query = {} }: Props) {
  const isCurrent = month === currentMonth();

  return (
    <nav className="month-switcher" aria-label="Month">
      <Link
        href={withQuery(path, query, { month: shiftMonth(month, -1), page: undefined })}
        className="btn btn-ghost btn-sm"
        aria-label="Previous month"
      >
        ‹
      </Link>
      <span className="month-label">{formatMonth(month)}</span>
      <Link
        href={withQuery(path, query, { month: shiftMonth(month, 1), page: undefined })}
        className="btn btn-ghost btn-sm"
        aria-label="Next month"
      >
        ›
      </Link>
      {!isCurrent && (
        <Link href={withQuery(path, query, { month: undefined, page: undefined })} className="btn btn-sm">
          This month
        </Link>
      )}
    </nav>
  );
}
