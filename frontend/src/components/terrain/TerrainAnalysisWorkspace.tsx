"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Microscope,
  Play,
  SlidersHorizontal,
  Square,
  TriangleAlert,
} from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  cancelTerrainJob,
  fetchTerrainJob,
  fetchTerrainModels,
  fetchTerrainPreflight,
  fetchTerrainResults,
  getTerrainCsvExportUrl,
  startTerrainAnalysis,
} from "@/lib/api";
import { useStudyRegionsQuery } from "@/lib/queries";
import { useAlpineStore } from "@/lib/store";
import type {
  InferenceScope,
  TerrainAnalyticsSummary,
  TerrainJobStatus,
  TerrainModelInfo,
  TerrainPreflightResponse,
} from "@/lib/types";

const USER_FRIENDLY_STAGES = [
  { id: "resource_validation", label: "Preparing imagery" },
  { id: "checkpoint_loading", label: "Loading terrain model" },
  { id: "raster_window_extraction", label: "Applying quality masks" },
  { id: "swin_inference", label: "Running terrain analysis" },
  { id: "tile_and_stats", label: "Generating map & stats" },
  { id: "result_ready", label: "Complete" },
];

function formatTerrainLabel(name: string): string {
  return name
    .replace("light_haze", "light haze")
    .replace("heavy_haze", "heavy haze")
    .replace(/_/g, " / ");
}

export function TerrainAnalysisWorkspace() {
  const studyRegionId = useAlpineStore((s) => s.studyRegionId);
  const selectedSceneId = useAlpineStore((s) => s.selectedSceneId);
  const setActiveResultKey = useAlpineStore((s) => s.setActiveResultKey);
  const setActiveAoiBounds = useAlpineStore((s) => s.setActiveAoiBounds);
  const { data: studyRegions } = useStudyRegionsQuery();

  const activeRegion = studyRegions?.find((r) => r.region_id === studyRegionId);
  const effectiveSceneId =
    selectedSceneId || activeRegion?.scenes[0]?.scene_id || "manali_jun26";

  const [models, setModels] = useState<TerrainModelInfo[]>([]);
  const [selectedModel, setSelectedModel] = useState("spectral_physics_v1");
  const [scope, setScope] = useState<InferenceScope>("quick_preview");
  const [scopeFilter, setScopeFilter] = useState<InferenceScope | null>(null);
  const [previewSize, setPreviewSize] = useState<number>(512);
  const [preflight, setPreflight] = useState<TerrainPreflightResponse | null>(null);
  const [job, setJob] = useState<TerrainJobStatus | null>(null);
  const [results, setResults] = useState<TerrainAnalyticsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [showScientificDetails, setShowScientificDetails] = useState(false);

  useEffect(() => {
    fetchTerrainModels()
      .then((m) => {
        setModels(m);
        if (m[0]) setSelectedModel(m[0].model_id);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetchTerrainPreflight(effectiveSceneId, scope, previewSize)
      .then((p) => setPreflight(p))
      .catch(() => setPreflight(null));
  }, [effectiveSceneId, scope, previewSize]);

  useEffect(() => {
    setResults(null);
    setJob(null);
    setActiveResultKey(null);
    setActiveAoiBounds(null);
    fetchTerrainResults(studyRegionId, effectiveSceneId, selectedModel, scopeFilter)
      .then((r) => {
        setResults(r);
        setActiveResultKey(r?.result_key || null);
        setActiveAoiBounds(r?.aoi_bounds_wgs84 || null);
        if (r && !scopeFilter) {
          setScope(r.scope);
        }
      })
      .catch(() => {
        setResults(null);
        setActiveResultKey(null);
        setActiveAoiBounds(null);
      });
  }, [
    studyRegionId,
    effectiveSceneId,
    selectedModel,
    scopeFilter,
    setActiveResultKey,
    setActiveAoiBounds,
  ]);

  useEffect(() => {
    if (!job || (job.status !== "QUEUED" && job.status !== "RUNNING")) return;
    const timer = setInterval(async () => {
      try {
        const updated = await fetchTerrainJob(job.job_id);
        setJob(updated);
        if (updated.status === "COMPLETED" && updated.analytics) {
          setResults(updated.analytics);
          setActiveResultKey(updated.analytics.result_key);
          setActiveAoiBounds(updated.analytics.aoi_bounds_wgs84 || null);
        }
      } catch {
        // ignore transient poll error
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [job, setActiveResultKey, setActiveAoiBounds]);

  const activeModel = models.find((m) => m.model_id === selectedModel);
  const isRunning = job?.status === "QUEUED" || job?.status === "RUNNING";
  const totalAreaKm2 = results
    ? results.class_stats.reduce((acc, s) => acc + s.area_km2, 0)
    : 0;

  const dominantClass = results?.class_stats.reduce(
    (best, cur) => (cur.percentage > best.percentage ? cur : best),
    results.class_stats[0]
  );

  const handleStart = async () => {
    setError(null);
    try {
      const started = await startTerrainAnalysis({
        region_id: studyRegionId,
        scene_id: effectiveSceneId,
        model_id: selectedModel,
        scope,
        preview_size: previewSize,
      });
      setJob(started);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start analysis");
    }
  };

  const handleCancel = async () => {
    if (!job) return;
    try {
      const cancelled = await cancelTerrainJob(job.job_id);
      setJob(cancelled);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Editorial Section Header + Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ebe8e0]/10">
        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#a8a69e]">
            Terrain Intelligence
          </h2>
          <p className="text-sm text-[#f2efe9] mt-1">
            Analyze satellite imagery for terrain composition, snow/ice coverage, and uncertainty.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!isRunning ? (
            <button
              type="button"
              disabled={!activeModel?.available || (preflight ? !preflight.feasible : false)}
              onClick={handleStart}
              className="inline-flex items-center gap-2 rounded-md bg-[#3b8c66] hover:bg-[#4ca379] text-[#f2efe9] font-semibold px-4 py-2 text-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Analyze Terrain
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-2 rounded-md bg-[#c95b4b]/20 hover:bg-[#c95b4b]/30 border border-[#c95b4b]/40 text-[#f2efe9] font-semibold px-4 py-2 text-xs transition-colors"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop Analysis
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowSettings((s) => !s)}
            aria-expanded={showSettings}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#181a17] hover:bg-[#20231f] border border-[#ebe8e0]/15 px-3.5 py-2 text-xs font-medium text-[#f2efe9] transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#a8a69e]" />
            Analysis Settings
            {showSettings ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#a8a69e]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#a8a69e]" />
            )}
          </button>

          {results && (
            <a
              href={getTerrainCsvExportUrl(studyRegionId, results.result_key)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#181a17] hover:bg-[#20231f] border border-[#ebe8e0]/15 px-3.5 py-2 text-xs font-medium text-[#f2efe9] transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#6ba3be]" />
              Export CSV
            </a>
          )}
        </div>
      </div>

      {/* Collapsible Analysis Settings */}
      {showSettings && (
        <div className="rounded-lg bg-[#181a17] border border-[#ebe8e0]/10 p-4 space-y-4 animate-alpine-in">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="terrain-model-select" className="block text-[11px] font-medium text-[#a8a69e]">
                Analysis Mode / Checkpoint
              </label>
              <select
                id="terrain-model-select"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full rounded-md bg-[#111210] border border-[#ebe8e0]/15 px-3 py-2 text-xs text-[#f2efe9] focus:outline-none focus:border-[#4ca379]"
              >
                {models.map((m) => (
                  <option key={m.model_id} value={m.model_id} disabled={!m.available}>
                    {m.name} {m.available ? "" : "(Checkpoint Missing)"}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="terrain-scope-select" className="block text-[11px] font-medium text-[#a8a69e]">
                Inference Scope
              </label>
              <select
                id="terrain-scope-select"
                value={scope}
                onChange={(e) => {
                  const next = e.target.value as InferenceScope;
                  setScope(next);
                  setScopeFilter(next);
                }}
                className="w-full rounded-md bg-[#111210] border border-[#ebe8e0]/15 px-3 py-2 text-xs text-[#f2efe9] focus:outline-none focus:border-[#4ca379]"
              >
                <option value="quick_preview">Quick Preview ({previewSize}×{previewSize} AOI)</option>
                <option value="full_scene">Full Scene (Entire Raster)</option>
              </select>
            </div>

            {scope === "quick_preview" && (
              <div className="space-y-1.5">
                <label htmlFor="preview-size-select" className="block text-[11px] font-medium text-[#a8a69e]">
                  Preview Dimensions
                </label>
                <select
                  id="preview-size-select"
                  value={previewSize}
                  onChange={(e) => setPreviewSize(Number(e.target.value))}
                  className="w-full rounded-md bg-[#111210] border border-[#ebe8e0]/15 px-3 py-2 text-xs text-[#f2efe9] focus:outline-none focus:border-[#4ca379]"
                >
                  <option value={512}>512 × 512 px</option>
                  <option value={1024}>1024 × 1024 px</option>
                </select>
              </div>
            )}
          </div>

          {preflight && (
            <div className="pt-2 border-t border-[#ebe8e0]/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#787770]">
              <span>
                Raster: <strong className="font-mono text-[#f2efe9]">{preflight.effective_width}×{preflight.effective_height}</strong> · Est. Windows:{" "}
                <strong className="font-mono text-[#f2efe9]">{preflight.estimated_windows.toLocaleString()}</strong> · Memmap:{" "}
                <strong className="font-mono text-[#f2efe9]">{preflight.estimated_memmap_mb} MB</strong>
              </span>
              <span className="font-mono">
                RAM {preflight.free_ram_gb} GB · Disk {preflight.free_disk_gb} GB · {preflight.gpu_name}
              </span>
            </div>
          )}

          {preflight?.warnings.map((w, idx) => (
            <div key={idx} className="rounded-md bg-[#d49b42]/10 border border-[#d49b42]/30 p-2.5 text-[11px] text-[#d49b42]">
              {w}
            </div>
          ))}
        </div>
      )}

      {/* Analysis Progress State */}
      {job && (isRunning || job.status === "FAILED") && (
        <div className="rounded-lg bg-[#181a17] border border-[#ebe8e0]/10 p-4 space-y-3 animate-alpine-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#f2efe9]">
              Analyzing {studyRegionId}
            </span>
            <span className="font-mono text-xs text-[#4ca379]">
              {job.progress_pct}% · {job.elapsed_seconds}s
              {job.eta_seconds !== null && job.eta_seconds !== undefined
                ? ` · ETA ${job.eta_seconds}s`
                : ""}
            </span>
          </div>

          <div className="w-full h-1.5 bg-[#ebe8e0]/10 rounded-sm overflow-hidden">
            <div
              className="h-full bg-[#4ca379] transition-all duration-300"
              style={{ width: `${job.progress_pct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {USER_FRIENDLY_STAGES.map((st) => {
              const active = job.stage === st.id;
              return (
                <div
                  key={st.id}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] border transition-colors ${
                    active
                      ? "bg-[#4ca379]/15 border-[#4ca379]/40 text-[#f2efe9] font-medium"
                      : "bg-[#111210] border-[#ebe8e0]/[0.06] text-[#787770]"
                  }`}
                >
                  {st.label}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-[#a8a69e]">{job.message}</p>
        </div>
      )}

      {error && (
        <div className="rounded-md bg-[#c95b4b]/10 border border-[#c95b4b]/30 p-3.5 text-[#f2efe9]">
          <p className="font-semibold text-[#c95b4b]">Analysis Could Not Start</p>
          <p className="text-xs mt-0.5 text-[#a8a69e]">{error}</p>
        </div>
      )}

      {/* Empty State vs Results */}
      {!results ? (
        <div className="py-6 text-center space-y-1.5">
          <p className="text-sm font-medium text-[#f2efe9]">
            Select a region and analyze the terrain to reveal classification and environmental insights.
          </p>
          <p className="text-xs text-[#a8a69e]">
            Active scene: <span className="font-mono text-[#f2efe9]">{studyRegionId} / {effectiveSceneId}</span>
          </p>
        </div>
      ) : (
        <div className="space-y-6 animate-alpine-in">
          {results.diagnostic_warning && (
            <div className="rounded-md bg-[#d49b42]/10 border border-[#d49b42]/30 p-3 text-[#f2efe9] flex items-start gap-2.5">
              <TriangleAlert className="w-4 h-4 text-[#d49b42] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#d49b42]">Diagnostic Notice</p>
                <p className="text-[11px] text-[#a8a69e] mt-0.5">{results.diagnostic_warning}</p>
              </div>
            </div>
          )}

          {/* Level 1: Clean Metric Strip (No nested boxes) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-2 border-b border-[#ebe8e0]/10">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a8a69e]">
                Dominant Terrain
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                {dominantClass && (
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: dominantClass.color_hex }}
                  />
                )}
                <span className="text-lg font-bold text-[#f2efe9] capitalize truncate">
                  {dominantClass ? formatTerrainLabel(dominantClass.class_name) : "—"}
                </span>
              </div>
              {dominantClass && (
                <div className="text-[11px] text-[#787770] mt-0.5 font-mono">
                  {dominantClass.percentage.toFixed(1)}% of analyzed area
                </div>
              )}
            </div>

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a8a69e]">
                Analyzed Area
              </div>
              <div className="text-lg font-bold font-mono text-[#f2efe9] mt-1.5">
                {totalAreaKm2.toFixed(2)} km²
              </div>
              <div className="text-[11px] text-[#787770] mt-0.5">
                {results.scope === "full_scene" ? "Full scene" : `Quick preview (${results.aoi_dims})`}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a8a69e]">
                Snow / Ice Coverage
              </div>
              <div className="text-lg font-bold font-mono text-[#6ba3be] mt-1.5">
                {results.snow_ice_pct.toFixed(1)}%
              </div>
              <div className="text-[11px] text-[#787770] mt-0.5 font-mono">
                {results.valid_coverage_pct.toFixed(1)}% valid pixels
              </div>
            </div>

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a8a69e]">
                Cloud Cover
              </div>
              <div className="text-lg font-bold font-mono text-[#f2efe9] mt-1.5">
                {results.cloud_pct.toFixed(1)}%
              </div>
              <div className="text-[11px] text-[#787770] mt-0.5">
                {results.udm2_available ? "UDM2 quality verified" : "Spectral estimate"}
              </div>
            </div>
          </div>

          {/* Visual Distribution Chart */}
          <div className="glass-panel rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#a8a69e]">
                Terrain Distribution
              </h3>
              <span className="font-mono text-[11px] text-[#787770]">
                {results.scene_id} · {results.acquisition_date}
              </span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={results.class_stats}>
                  <XAxis
                    dataKey="class_name"
                    tick={{ fill: "#a8a69e", fontSize: 11 }}
                    stroke="rgba(235,232,224,0.1)"
                    tickFormatter={(v) => formatTerrainLabel(String(v))}
                  />
                  <YAxis
                    tick={{ fill: "#a8a69e", fontSize: 11 }}
                    stroke="rgba(235,232,224,0.1)"
                    unit="%"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#181a17",
                      borderColor: "rgba(235,232,224,0.15)",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#f2efe9",
                    }}
                  />
                  <Bar dataKey="percentage" name="Coverage (%)" radius={[4, 4, 0, 0]}>
                    {results.class_stats.map((entry) => (
                      <Cell key={entry.class_name} fill={entry.color_hex} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Level 2: Expandable Scientific Details */}
          <div className="rounded-xl border border-[#ebe8e0]/10 bg-[#181a17]/60 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowScientificDetails((v) => !v)}
              aria-expanded={showScientificDetails}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#f2efe9] hover:bg-[#20231f]/60 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Microscope className="w-4 h-4 text-[#4ca379]" />
                Scientific Details &amp; Model Telemetry
              </span>
              {showScientificDetails ? (
                <ChevronUp className="w-4 h-4 text-[#a8a69e]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#a8a69e]" />
              )}
            </button>

            {showScientificDetails && (
              <div className="px-4 pb-4 pt-3 border-t border-[#ebe8e0]/10 space-y-4 animate-alpine-in">
                <div className="rounded-md bg-[#d49b42]/10 border border-[#d49b42]/25 p-3 flex items-start gap-2">
                  <TriangleAlert className="w-4 h-4 text-[#d49b42] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#d49b42]">
                      {activeModel
                        ? `${activeModel.experimental ? "EXPERIMENTAL" : "OBSERVATIONAL"} — ${activeModel.name}`
                        : "EXPERIMENTAL — Historical Phase 6.4 Baseline"}
                    </p>
                    <p className="text-[11px] text-[#a8a69e] mt-0.5">
                      {activeModel?.benchmark_note ||
                        "34.62% acc · 0.1326 Macro-F1 · 10.59% snow precision · 90.00% snow recall. Not validated navigation evidence."}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[11px] py-2 border-b border-[#ebe8e0]/10">
                  <div>
                    <span className="text-[#a8a69e] block">Model Provenance</span>
                    <span className="font-mono text-[#f2efe9] mt-0.5 block">
                      {results.experimental_label} ({results.model_fingerprint})
                    </span>
                  </div>
                  <div>
                    <span className="text-[#a8a69e] block">Mean Entropy</span>
                    <span className="font-mono text-[#f2efe9] mt-0.5 block">
                      {results.entropy_available && results.mean_entropy !== null
                        ? results.mean_entropy.toFixed(3)
                        : "N/A (Non-Neural)"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#a8a69e] block">Inference Runtime</span>
                    <span className="font-mono text-[#f2efe9] mt-0.5 block">
                      {results.elapsed_seconds.toFixed(2)}s · {results.total_valid_pixels.toLocaleString()} px
                    </span>
                  </div>
                  <div>
                    <span className="text-[#a8a69e] block">AOI Bounds (WGS84)</span>
                    <span className="font-mono text-[#6ba3be] mt-0.5 block">
                      {results.aoi_bounds_wgs84
                        ? `${results.aoi_bounds_wgs84[1].toFixed(4)}°–${results.aoi_bounds_wgs84[3].toFixed(4)}°N, ${results.aoi_bounds_wgs84[0].toFixed(4)}°–${results.aoi_bounds_wgs84[2].toFixed(4)}°E`
                        : "Local raster coords"}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 text-[11px] text-[#a8a69e]">
                  <div>
                    <strong className="text-[#f2efe9]">UDM2 Quality-Mask Indicator</strong> (not ground truth):{" "}
                    {results.udm2_available
                      ? `Snow ${results.udm2_snow_pct?.toFixed(1)}% · Cloud ${results.udm2_cloud_pct?.toFixed(1)}% · Shadow ${results.udm2_shadow_pct?.toFixed(1)}% · Haze ${results.udm2_haze_pct?.toFixed(1)}% · Model/UDM2 Disagreement ${results.udm2_disagreement_pct?.toFixed(1)}%`
                      : "Unavailable for this composite scene (atmospheric quality unknown)."}
                  </div>
                  {results.spectral_diagnostics && results.model_id === "udm2_observation_v1" && (
                    <div className="font-mono text-[#6ba3be]">
                      UDM2 Policy ({results.total_valid_pixels.toLocaleString()} px) — Raw Clear: {results.spectral_diagnostics.udm2_raw_clear_pct?.toFixed(2)}% · Snow-Free Clear: {results.spectral_diagnostics.udm2_exclusive_clear_pct?.toFixed(2)}% · Snow: {results.spectral_diagnostics.udm2_snow_pct?.toFixed(2)}%
                    </div>
                  )}
                  {results.spectral_diagnostics && results.model_id !== "udm2_observation_v1" && (
                    <div className="font-mono text-[#6ba3be]">
                      Multispectral Indices — Mean NDVI: {results.spectral_diagnostics.mean_ndvi?.toFixed(3)} · Mean Snow Index: {results.spectral_diagnostics.mean_snow_score?.toFixed(3)} · Mean Brightness: {results.spectral_diagnostics.mean_brightness?.toFixed(3)}
                    </div>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#ebe8e0]/10 text-[#a8a69e]">
                        <th className="py-2 pr-3">Class</th>
                        <th className="py-2 pr-3">Pixels</th>
                        <th className="py-2 pr-3">Filtered %</th>
                        <th className="py-2 pr-3">Raw %</th>
                        <th className="py-2">Area (km²)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.class_stats.map((st) => {
                        const rawMatch = results.raw_class_stats?.find((r) => r.class_id === st.class_id);
                        return (
                          <tr key={st.class_id} className="border-b border-[#ebe8e0]/[0.05]">
                            <td className="py-2 pr-3 flex items-center gap-2 capitalize text-[#f2efe9]">
                              <span
                                className="w-2.5 h-2.5 rounded-sm inline-block"
                                style={{ backgroundColor: st.color_hex }}
                              />
                              {formatTerrainLabel(st.class_name)}
                            </td>
                            <td className="py-2 pr-3 font-mono text-[#a8a69e]">
                              {st.pixel_count.toLocaleString()}
                            </td>
                            <td className="py-2 pr-3 font-mono text-[#f2efe9]">
                              {st.percentage.toFixed(2)}%
                            </td>
                            <td className="py-2 pr-3 font-mono text-[#787770]">
                              {rawMatch ? `${rawMatch.percentage.toFixed(2)}%` : "—"}
                            </td>
                            <td className="py-2 font-mono text-[#6ba3be]">
                              {st.area_km2.toFixed(3)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
