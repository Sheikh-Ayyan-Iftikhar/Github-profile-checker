"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface Row { label: string; earned: number; remaining: number; max: number }

export function CategoryChart({ rows }: { rows: Row[] }) {
  return (
    <div className="h-64 w-full" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 12, top: 4, bottom: 4 }} barSize={14}>
          <CartesianGrid horizontal={false} stroke="#262d3b" />
          <XAxis type="number" hide domain={[0, 25]} />
          <YAxis type="category" dataKey="label" width={150} tick={{ fill: "#98a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: "#171c28" }}
            contentStyle={{ background: "#171c28", border: "1px solid #262d3b", borderRadius: 10, color: "#eef2fa" }}
            formatter={(value, name) => [String(value), name === "earned" ? "Earned" : "Missing"]}
          />
          <Bar dataKey="earned" stackId="a" fill="#6ee7a8" radius={[4, 0, 0, 4]} isAnimationActive={false} />
          <Bar dataKey="remaining" stackId="a" fill="#262d3b" radius={[0, 4, 4, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
