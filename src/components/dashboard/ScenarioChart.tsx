"use client";

import { useSyncExternalStore } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { PortfolioExitReport } from "@/lib/analytics/exit-model";
import { formatUsd, formatPct } from "@/lib/utils";

interface ScenarioChartProps {
  data: PortfolioExitReport["scenarioComparison"];
}

const subscribeNoop = () => () => {};

export function ScenarioChart({ data }: ScenarioChartProps) {
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <div className="h-[260px] w-full rounded-lg bg-[#0A0F18] animate-pulse border border-slate-800/60" />
    );
  }

  const chartData = data.map((item) => ({
    name: item.label,
    nominalUsd: Number(item.nominalUsd.toFixed(2)),
    estimatedExitUsd: Number(item.estimatedExitUsd.toFixed(2)),
    recoveryRatio: item.recoveryRatio,
  }));

  return (
    <div className="h-[260px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 12, right: 12, left: 4, bottom: 4 }}
          barGap={8}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#1C2433" vertical={false} />
          <XAxis
            dataKey="name"
            stroke="#64748B"
            fontSize={12}
            tickLine={false}
            axisLine={{ stroke: "#1C2433" }}
          />
          <YAxis
            stroke="#64748B"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(val: number) =>
              val >= 1_000_000
                ? `$${(val / 1_000_000).toFixed(1)}M`
                : val >= 1_000
                  ? `$${(val / 1_000).toFixed(0)}K`
                  : `$${val}`
            }
          />
          <Tooltip
            cursor={{ fill: "rgba(30, 41, 59, 0.35)" }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0]?.payload as (typeof chartData)[number] | undefined;
              if (!row) return null;
              return (
                <div className="rounded-lg border border-slate-700 bg-[#0B1019] px-3 py-2.5 shadow-xl text-xs">
                  <p className="font-semibold text-slate-100 mb-1.5">{label} Regime</p>
                  <div className="space-y-1 font-mono tabular-nums">
                    <div className="flex items-center justify-between gap-4 text-slate-300">
                      <span>Nominal Value:</span>
                      <span>{formatUsd(row.nominalUsd)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-emerald-400">
                      <span>Est. Exit Value:</span>
                      <span>{formatUsd(row.estimatedExitUsd)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-amber-300 border-t border-slate-800 pt-1 mt-1">
                      <span>Recovery Ratio:</span>
                      <span>{formatPct(row.recoveryRatio)}</span>
                    </div>
                  </div>
                </div>
              );
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
            formatter={(value) =>
              value === "nominalUsd" ? "Nominal Value (Paper)" : "Est. Exit Value (Model)"
            }
          />
          <Bar
            dataKey="nominalUsd"
            fill="#475569"
            radius={[4, 4, 0, 0]}
            maxBarSize={42}
          />
          <Bar
            dataKey="estimatedExitUsd"
            fill="#10B981"
            radius={[4, 4, 0, 0]}
            maxBarSize={42}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
