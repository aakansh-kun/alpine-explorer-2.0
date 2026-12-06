"use client";

import React from "react";
import {
  Area,
  Bar,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle } from "lucide-react";
import { useAnnualClimateQuery } from "@/lib/queries";
import type { ClimateAnomalyAlert } from "@/lib/types";

interface ClimateAnomalyChartProps {
  regionId: string;
  currentMonth: number;
  anomalyAlerts: ClimateAnomalyAlert[];
}

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function ClimateAnomalyChart({
  regionId,
  currentMonth,
  anomalyAlerts,
}: ClimateAnomalyChartProps) {
  const { data: annual, isLoading } = useAnnualClimateQuery(regionId);

  const chartData = (annual || []).map((m) => ({
    label: MONTH_SHORT[m.month - 1] || `M${m.month}`,
    month: m.month,
    temp_mean_c: m.temp_mean_c,
    temp_band: [
      Number((m.temp_mean_c - m.temp_std_c).toFixed(1)),
      Number((m.temp_mean_c + m.temp_std_c).toFixed(1)),
    ],
    precip_mean_mm: m.precip_mean_mm,
    snow_likelihood_pct: m.snow_likelihood_pct,
  }));

  const activeLabel = MONTH_SHORT[currentMonth - 1] || `M${currentMonth}`;

  return (
    <div className="space-y-3">
      {anomalyAlerts.length > 0 && (
        <div className="space-y-1.5">
          {anomalyAlerts.map((alert, idx) => (
            <div
              key={`${alert.taxonomy_key}-${idx}`}
              className={`rounded-lg border px-3 py-2 text-xs flex items-start gap-2 ${
                alert.severity === "SEVERE"
                  ? "bg-rose-950/50 border-rose-500/40 text-rose-200"
                  : "bg-amber-950/50 border-amber-500/40 text-amber-200"
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-orbitron font-semibold text-[11px]">
                    {alert.taxonomy_key}
                  </span>
                  {typeof alert.z_score === "number" && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/30">
                      Z={alert.z_score.toFixed(2)}
                    </span>
                  )}
                </div>
                <p className="text-[11px] opacity-90 mt-0.5">{alert.narrative}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="h-[245px] w-full rounded-lg bg-white/5 animate-pulse" />
      ) : (
        <div className="h-[245px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <XAxis
                dataKey="label"
                tick={{ fill: "#a8a69e", fontSize: 10 }}
                stroke="rgba(235,232,224,0.1)"
              />
              <YAxis
                yAxisId="temp"
                tick={{ fill: "#6ba3be", fontSize: 10 }}
                stroke="rgba(235,232,224,0.1)"
                unit="°C"
              />
              <YAxis
                yAxisId="precip"
                orientation="right"
                tick={{ fill: "#a8a69e", fontSize: 10 }}
                stroke="rgba(235,232,224,0.1)"
                unit="mm"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#181a17",
                  borderColor: "rgba(235,232,224,0.15)",
                  borderRadius: "8px",
                  fontSize: "11px",
                  color: "#f2efe9",
                }}
              />
              <Bar
                yAxisId="precip"
                dataKey="precip_mean_mm"
                name="Mean Precip (mm)"
                fill="#787770"
                fillOpacity={0.38}
                radius={[2, 2, 0, 0]}
              />
              <Area
                yAxisId="temp"
                type="monotone"
                dataKey="temp_band"
                name="Temp μ ± 1σ (°C)"
                fill="rgba(107, 163, 190, 0.14)"
                stroke="none"
              />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="temp_mean_c"
                name="Mean Temp (°C)"
                stroke="#6ba3be"
                strokeWidth={2}
                dot={{ r: 2, fill: "#6ba3be" }}
              />
              <ReferenceLine
                yAxisId="temp"
                x={activeLabel}
                stroke="#d49b42"
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="text-[10px] text-slate-400">
        10-year monthly regional baselines (`historical_climate_baselines.json`); dashed line marks selected month.
      </p>
    </div>
  );
}
