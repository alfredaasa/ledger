"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatMoney } from "@/lib/money";
import type { CategorySpend } from "@/lib/reports";

interface Props {
  data: CategorySpend[];
  currency: string;
}

export function CategoryDonut({ data, currency }: Props) {
  const rows = data.map((d) => ({ name: d.name, value: d.cents, color: d.color }));

  return (
    <div className="chart" role="img" aria-label="Spending by category">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={rows}
            dataKey="value"
            nameKey="name"
            innerRadius="58%"
            outerRadius="90%"
            paddingAngle={rows.length > 1 ? 2 : 0}
            stroke="none"
            isAnimationActive={false}
          >
            {rows.map((row) => (
              <Cell key={row.name} fill={row.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 8,
            }}
            formatter={(value) => formatMoney(Number(value), currency)}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
