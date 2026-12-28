"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { TrendPoint } from "@/lib/reports";

interface Props {
  data: TrendPoint[];
  currency: string;
}

export function TrendChart({ data, currency }: Props) {
  const rows = data.map((point) => ({
    label: formatMonth(point.month, "short"),
    Income: point.incomeCents / 100,
    Expenses: point.expenseCents / 100,
  }));

  const compact = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  });

  return (
    <div className="chart" role="img" aria-label="Income and expenses over the last six months">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={rows} barGap={4} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
          <YAxis
            width={56}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--text-muted)", fontSize: 12 }}
            tickFormatter={(value: number) => compact.format(value)}
          />
          <Tooltip
            cursor={{ fill: "var(--surface-2)" }}
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 8,
            }}
            formatter={(value) => formatMoney(Math.round(Number(value) * 100), currency)}
          />
          <Bar dataKey="Income" fill="var(--income)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          <Bar dataKey="Expenses" fill="var(--expense)" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
