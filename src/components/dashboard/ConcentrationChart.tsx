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
  Cell,
} from "recharts";
import type { HoldingExitAnalysis } from "@/lib/analytics/exit-model";
import { formatUsd, formatPct } from "@/lib/utils";

interface ConcentrationChartProps {
  holdings: HoldingExitAnalysis[];
}

const subscribeNoop = () => () => {};

export function ConcentrationChart({ holdings }: ConcentrationChartProps) {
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

  const priced = holdings
    .filter((h) => h.estimatedExitUsd !== null && h.nominalUsd !== null && h.nominalUsd > 0)
    .slice(0, 6);

  if (priced.length === 0) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed border-slate-800 text-xs text-slate-500">
        No modeled assets available to plot liquidity gap.
      </div>
    );
  }

  const chartData = priced.map((h) => ({
    symbol: h.symbol,
    nominalUsd: Number((h.nominalUsd ?? 0).toFixed(2)),
    estimatedExitUsd: Number((h.estimatedExitUsd ?? 0).toFixed(2)),
    haircutUsd: Number((h.haircutUsd ?? 0).toFixed(2)),
    slippagePct: h.estimatedSlippagePct ?? 0,
    riskTier: h.riskTier,
  }));

  const getColor = (tier: HoldingExitAnalysis["riskTier"]) => {
    if (tier === "liquid") return "#10B981";
    if (tier === "moderate") return "#F59E0B";
    return "#EF4444";
  };

  return (
    <div className="h-[260px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 8, right: 16, left: 4, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#1C2433" horizontal={false} />
          <XAxis
            type="number"
            stroke="#64748B"
            fontSize={11}
            tickLine={false}
            axisLine={{ stroke: "#1C2433" }}
            tickFormatter={(val: number) =>
              val >= 1_000_000
                ? `$${(val / 1_000_000).toFixed(1)}M`
                : val >= 1_000
                  ? `$${(val / 1_000).toFixed(0)}K`
                  : `$${val}`
            }
          />
          <YAxis
            type="category"
            dataKey="symbol"
            stroke="#94A3B8"
            fontSize={12}
            width={72}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(30, 41, 59, 0.35)" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0]?.payload as (typeof chartData)[number] | undefined;
              if (!row) return null;
              return (
                <div className="rounded-lg border border-slate-700 bg-[#0B1019] px-3 py-2.5 shadow-xl text-xs">
                  <p className="font-semibold text-slate-100 mb-1.5">{row.symbol}</p>
                  <div className="space-y-1 font-mono tabular-nums">
                    <div className="flex justify-between gap-4 text-slate-300">
                      <span>Nominal:</span>
                      <span>{formatUsd(row.nominalUsd)}</span>
                    </div>
                    <div className="flex justify-between gap-4 text-emerald-400">
                      <span>Est. Exit:</span>
                      <span>{formatUsd(row.estimatedExitUsd)}</span>
                    </div>
                    <div className="flex justify-between gap-4 text-rose-400">
                      <span>Est. Haircut:</span>
                      <span>-{formatUsd(row.haircutUsd)}</span>
                    </div>
                    <div className="flex justify-between gap-4 text-amber-300 border-t border-slate-800 pt-1 mt-1">
                      <span>Est. Slippage:</span>
                      <span>{formatPct(row.slippagePct)}</span>
                    </div>
                  </div>
                </div>
              );
            }}
          />
          <Bar
            dataKey="estimatedExitUsd"
            stackId="exit"
            radius={[0, 0, 0, 0]}
            maxBarSize={22}
          >
            {chartData.map((entry, idx) => (
              <Cell key={`exit-${idx}`} fill={getColor(entry.riskTier)} />
            ))}
          </Bar>
          <Bar
            dataKey="haircutUsd"
            stackId="exit"
            fill="rgba(239, 68, 68, 0.28)"
            stroke="rgba(239, 68, 68, 0.55)"
            radius={[0, 4, 4, 0]}
            maxBarSize={22}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
