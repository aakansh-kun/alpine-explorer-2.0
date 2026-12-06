"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  FileSpreadsheet,
  FlaskConical,
  Microscope,
  Radar,
} from "lucide-react";
import { AltimeterGauge } from "@/components/dashboard/AltimeterGauge";
import { ClimateAnomalyChart } from "@/components/dashboard/ClimateAnomalyChart";
import { CriteriaRadarChart } from "@/components/dashboard/CriteriaRadarChart";
import { DiagnosticLedger } from "@/components/dashboard/DiagnosticLedger";
import { GlassCard } from "@/components/ui/GlassCard";
import { SkeletonLoader } from "@/components/ui/SkeletonLoader";
import {
  useProfilesQuery,
  useRegionsQuery,
  useSuitabilityQuery,
} from "@/lib/queries";
import { useAlpineStore } from "@/lib/store";
import type { TravelerProfile } from "@/lib/types";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const PROFILE_META: Record<
  Exclude<TravelerProfile, "CUSTOM">,
  { title: string; summary: string }
> = {
  CASUAL_TOURIST: {
    title: "Casual Tourist",
    summary: "Balanced conditions with preference for road access and clear weather.",
  },
  HIGH_ALTITUDE_TREKKER: {
    title: "High-Altitude Trekker",
    summary: "Greater emphasis on terrain stability and severe-weather exposure.",
  },
  EMERGENCY_TRANSPORT: {
    title: "Emergency Transport",
    summary: "Prioritizes corridor passability and transit access.",
  },
};

function verdictStyle(verdict: string) {
  if (verdict === "SAFE") {
    return {
      dot: "bg-[#4ca379]",
      text: "text-[#4ca379]",
      label: "Good Conditions",
    };
  }
  if (verdict === "CAUTION") {
    return {
      dot: "bg-[#d49b42]",
      text: "text-[#d49b42]",
      label: "Exercise Caution",
    };
  }
  return {
    dot: "bg-[#c95b4b]",
    text: "text-[#c95b4b]",
    label: "Hazardous Conditions",
  };
}

function formatFactorScore(val: unknown): { display: string; pct: number } {
  if (typeof val === "number" && Number.isFinite(val)) {
    return {
      display: String(Math.round(val)),
      pct: Math.min(100, Math.max(0, val)),
    };
  }
  return { display: "—", pct: 0 };
}

export function SuitabilityWorkspace() {
  const regionId = useAlpineStore((s) => s.regionId);
  const month = useAlpineStore((s) => s.month);
  const profile = useAlpineStore((s) => s.profile);
  const activePreset = useAlpineStore((s) => s.activePreset);
  const terrainOverride = useAlpineStore((s) => s.terrainOverride);
  const weatherOverride = useAlpineStore((s) => s.weatherOverride);
  const roadOverride = useAlpineStore((s) => s.roadOverride);

  const setRegion = useAlpineStore((s) => s.setRegion);
  const setMonth = useAlpineStore((s) => s.setMonth);
  const setProfile = useAlpineStore((s) => s.setProfile);
  const setSimulationDrawer = useAlpineStore((s) => s.setSimulationDrawer);

  const [showBreakdown, setShowBreakdown] = useState(false);

  const { data: ahpRegions } = useRegionsQuery();
  const { data: profiles } = useProfilesQuery();
  const {
    data: suitability,
    isLoading,
    isError,
    error,
  } = useSuitabilityQuery(regionId, month, profile, {
    terrain: terrainOverride,
    weather: weatherOverride,
    road: roadOverride,
  });

  // Real AHP sub_scores keys from Alpine-2.0 backend: terrain, weather, road, climate
  const subScoreItems = suitability
    ? [
        { label: "Terrain", value: suitability.sub_scores?.terrain },
        { label: "Weather", value: suitability.sub_scores?.weather },
        { label: "Road Access", value: suitability.sub_scores?.road },
        { label: "Climate", value: suitability.sub_scores?.climate },
      ]
    : [];

  const activeProfileTitle =
    PROFILE_META[profile === "CUSTOM" ? "CASUAL_TOURIST" : profile].title;

  return (
    <div className="space-y-6 animate-alpine-in">
      {/* Compact Corridor, Month & Profile Context Bar */}
      <div className="border-y border-[#ebe8e0]/10 bg-[#181a17]/75 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            <div className="space-y-1.5">
              <label
                htmlFor="suitability-corridor-select"
                className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a8a69e]"
              >
                <Compass className="w-3.5 h-3.5 text-[#4ca379]" />
                Travel Corridor
              </label>
              <select
                id="suitability-corridor-select"
                value={regionId}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full rounded-md bg-[#111210] border border-[#ebe8e0]/15 px-3 py-2 text-xs text-[#f2efe9] focus:outline-none focus:border-[#4ca379]"
              >
                {(ahpRegions || []).map((r) => (
                  <option key={r.region_id} value={r.region_id}>
                    {r.name} ({r.elevation_m}m)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em]">
                <span className="flex items-center gap-1.5 text-[#a8a69e]">
                  <Calendar className="w-3.5 h-3.5 text-[#6ba3be]" />
                  Travel Month
                </span>
                <span className="text-[#4ca379]">{MONTH_NAMES[month - 1]}</span>
              </div>
              <div className="pt-2">
                <input
                  type="range"
                  aria-label="Travel month selector"
                  min={1}
                  max={12}
                  step={1}
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="w-full accent-[#4ca379] cursor-pointer h-1.5 bg-[#ebe8e0]/15 rounded"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activePreset && (
              <span className="rounded-md bg-[#d49b42]/15 border border-[#d49b42]/30 px-2.5 py-1.5 text-[11px] font-mono text-[#d49b42]">
                Sim: {activePreset.replace(/_/g, " ")}
              </span>
            )}
            <button
              type="button"
              onClick={() => setSimulationDrawer(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#20231f] hover:bg-[#272b26] border border-[#ebe8e0]/15 px-3.5 py-2 text-xs font-medium text-[#f2efe9] transition-colors"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#6ba3be]" />
              Simulate Conditions
            </button>
          </div>
        </div>

        {/* Flatter Selectable Traveler Profile Rows */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-3 border-t border-[#ebe8e0]/10">
          {(
            [
              "CASUAL_TOURIST",
              "HIGH_ALTITUDE_TREKKER",
              "EMERGENCY_TRANSPORT",
            ] as const
          ).map((key) => {
            const active = profile === key;
            const meta = PROFILE_META[key];
            const serverProf = profiles?.find((p) => p.profile === key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setProfile(key)}
                className={`text-left rounded-md px-3 py-2 border transition-colors ${
                  active
                    ? "bg-[#4ca379]/12 border-[#4ca379]/50 text-[#f2efe9]"
                    : "bg-[#111210]/60 border-[#ebe8e0]/[0.08] text-[#a8a69e] hover:text-[#f2efe9] hover:border-[#ebe8e0]/20"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{meta.title}</span>
                  {serverProf && (
                    <span className="font-mono text-[10px] text-[#787770]">
                      CR {serverProf.consistency_ratio.toFixed(3)}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#787770] mt-0.5 line-clamp-1">
                  {meta.summary}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {isError && (
        <div className="rounded-md bg-[#c95b4b]/10 border border-[#c95b4b]/30 p-4 text-xs text-[#f2efe9] space-y-1">
          <p className="font-semibold text-[#c95b4b]">Suitability Engine Unreachable</p>
          <p className="text-[#a8a69e]">{error instanceof Error ? error.message : "Network error"}</p>
        </div>
      )}

      {/* Level 1: Editorial Suitability Hero + Climate Research Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-6 glass-panel rounded-xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-[#ebe8e0]/10 pb-3">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a8a69e]">
              Travel Suitability
            </span>
            <span className="text-xs text-[#a8a69e]">
              {regionId.replace(/_/g, " ")} · {MONTH_NAMES[month - 1]} · {activeProfileTitle}
            </span>
          </div>

          {isLoading || !suitability ? (
            <SkeletonLoader className="h-64" />
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                {/* Prominent Numeric Score + Status */}
                <div className="space-y-2 flex-1">
                  <div className="text-5xl font-bold tracking-tight font-mono text-[#f2efe9]">
                    {Number.isFinite(suitability.final_score)
                      ? suitability.final_score.toFixed(1)
                      : "—"}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
                      <span
                        className={`w-2 h-2 rounded-full ${verdictStyle(suitability.verdict).dot}`}
                      />
                      <span className={verdictStyle(suitability.verdict).text}>
                        {suitability.verdict} · {verdictStyle(suitability.verdict).label}
                      </span>
                    </span>

                    {suitability.diagnostics.acute_clamp_applied && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#c95b4b]/15 border border-[#c95b4b]/35 px-2 py-0.5 text-[10px] font-medium text-[#c95b4b]">
                        <AlertTriangle className="w-3 h-3" />
                        Hazard Clamp Active
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-[#a8a69e] leading-relaxed pt-1">
                    {suitability.narrative_advisory}
                  </p>
                </div>

                <div className="shrink-0">
                  <AltimeterGauge
                    score={suitability.final_score}
                    verdict={suitability.verdict}
                    loading={isLoading}
                  />
                </div>
              </div>

              {/* Clean Environmental Factor Rows */}
              <div className="space-y-3 pt-4 border-t border-[#ebe8e0]/10">
                {subScoreItems.map((item) => {
                  const formatted = formatFactorScore(item.value);
                  return (
                    <div key={item.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold uppercase tracking-[0.12em] text-[#a8a69e]">
                          {item.label}
                        </span>
                        <span className="font-mono font-semibold text-[#f2efe9]">
                          {formatted.display}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#ebe8e0]/10 rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-[#4ca379] transition-all duration-500"
                          style={{ width: `${formatted.pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-[#787770]">
                Advisory guidance only — verify local road &amp; weather advisories before departure.
              </p>
            </div>
          )}
        </section>

        <GlassCard
          className="xl:col-span-6"
          title="10-Year Climatology & Anomalies"
          subtitle={`Monthly μ ± 1σ Temperature Band (${regionId.replace(/_/g, " ")})`}
          icon={<CloudRain className="w-4 h-4 text-[#6ba3be]" />}
        >
          <ClimateAnomalyChart
            regionId={regionId}
            currentMonth={month}
            anomalyAlerts={suitability?.anomaly_alerts || []}
          />
        </GlassCard>
      </div>

      {/* Level 2: Progressive Disclosure ("Why this score? · Scientific Breakdown") */}
      <div className="glass-panel rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowBreakdown((v) => !v)}
          aria-expanded={showBreakdown}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#20231f]/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Microscope className="w-4 h-4 text-[#4ca379]" />
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#f2efe9]">
                Why this score? · Scientific Breakdown
              </h3>
              <p className="text-xs text-[#a8a69e] mt-0.5">
                Inspect AHP criteria weights, ∂S/∂wᵢ sensitivity gradients, penalties, provenance &amp; hazard clamps
              </p>
            </div>
          </div>
          {showBreakdown ? (
            <ChevronUp className="w-4 h-4 text-[#a8a69e] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#a8a69e] shrink-0" />
          )}
        </button>

        {showBreakdown && (
          <div className="px-5 pb-5 pt-4 border-t border-[#ebe8e0]/10 grid grid-cols-1 xl:grid-cols-2 gap-6 animate-alpine-in">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#f2efe9]">
                <Radar className="w-4 h-4 text-[#6ba3be]" />
                AHP Criteria &amp; Sensitivity
              </div>
              {isLoading || !suitability ? (
                <SkeletonLoader className="h-52" />
              ) : (
                <CriteriaRadarChart
                  subScores={suitability.sub_scores}
                  weights={suitability.criteria_weights}
                  sensitivityGradients={
                    suitability.diagnostics.sensitivity_gradients
                  }
                  tippingPointMargins={
                    suitability.diagnostics.tipping_point_margins
                  }
                />
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#f2efe9]">
                <FileSpreadsheet className="w-4 h-4 text-[#6ba3be]" />
                Diagnostic Deduction Ledger
              </div>
              {isLoading || !suitability ? (
                <SkeletonLoader className="h-52" />
              ) : (
                <DiagnosticLedger
                  diagnostics={suitability.diagnostics}
                  provenance={suitability.data_provenance}
                  narrative={suitability.narrative_advisory}
                  verdict={suitability.verdict}
                  finalScore={suitability.final_score}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
