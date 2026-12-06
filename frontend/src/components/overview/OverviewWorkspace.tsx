"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Server,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SystemStatusPanel } from "@/components/ui/SystemStatusPanel";
import { useStudyRegionsQuery } from "@/lib/queries";

export type WorkspaceId =
  | "overview"
  | "terrain"
  | "suitability"
  | "gps"
  | "assistant";

interface PipelineStage {
  id: string;
  num: string;
  title: string;
  status: "VERIFIED" | "IMPLEMENTED" | "EXPERIMENTAL" | "BLOCKED";
  branch: "runtime" | "offline";
  inputs: string;
  outputs: string;
  summary: string;
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: "acq",
    num: "01",
    title: "Satellite Acquisition",
    status: "VERIFIED",
    branch: "runtime",
    inputs: "PlanetScope Dove Classic (4-band) & SuperDove (8-band)",
    outputs: "17 composites + 9 SuperDove strips",
    summary: "Raw GeoTIFF archives across Manali, Munsyari, Darjeeling, and Ooty.",
  },
  {
    id: "reg",
    num: "02",
    title: "Canonical Registry",
    status: "VERIFIED",
    branch: "runtime",
    inputs: "scenes.json, strips.json",
    outputs: "WGS84 bounds, CRS, SHA256 provenance",
    summary: "Phase 1 registry isolates duplicates and enforces exact scene metadata.",
  },
  {
    id: "prep",
    num: "03",
    title: "Geospatial Preprocessing",
    status: "VERIFIED",
    branch: "runtime",
    inputs: "Windowed Rasterio reads (224×224)",
    outputs: "Sensor-routed RGB / 8-band tensors",
    summary: "Out-of-core windowed streaming without loading full rasters into RAM.",
  },
  {
    id: "udm2",
    num: "04",
    title: "UDM2 Quality Assessment",
    status: "VERIFIED",
    branch: "runtime",
    inputs: "8-band UDM2 quality masks",
    outputs: "Snow/cloud/shadow/haze indicators",
    summary: "Quality auditing only; strictly excluded from neural network inputs.",
  },
  {
    id: "gt",
    num: "05",
    title: "Ground Truth & Splits",
    status: "VERIFIED",
    branch: "offline",
    inputs: "562 harmonized reviews (156 locked test)",
    outputs: ">= 2.0 km spatial-buffer splits",
    summary: "Leakage-aware dataset splitting; Manali March quarantined.",
  },
  {
    id: "swin",
    num: "06",
    title: "Multispectral Swin",
    status: "EXPERIMENTAL",
    branch: "runtime",
    inputs: "Adapted RGB + Sobel ridge override",
    outputs: "6-class logits (T*=2.3315, tau*=0.34)",
    summary: "Phase 6.4 historical checkpoint (34.62% acc, 0.1326 Macro-F1).",
  },
  {
    id: "train",
    num: "07",
    title: "Training & Evaluation",
    status: "BLOCKED",
    branch: "offline",
    inputs: "197 train samples (2 classes only)",
    outputs: "Halted by LabelSufficiencyGate",
    summary: "Full 6-class training blocked until all 6 classes have sufficient verified labels.",
  },
  {
    id: "infer",
    num: "08",
    title: "Sliding-Window Inference",
    status: "IMPLEMENTED",
    branch: "runtime",
    inputs: "224×224 patches, stride 112, Hann window",
    outputs: "Classified COG, Entropy COG, Slippy tiles",
    summary: "Disk-backed memmap accumulation + blockwise COG export.",
  },
  {
    id: "ahp",
    num: "09",
    title: "AHP Suitability",
    status: "VERIFIED",
    branch: "runtime",
    inputs: "4-criteria AHP + 10-yr climate baselines",
    outputs: "0–100 score, deductions & hazard clamps",
    summary: "Advisory only; non-overridable acute hazard clamps (<= 20.0).",
  },
  {
    id: "gps_ai",
    num: "10",
    title: "GPS & Grounded AI",
    status: "IMPLEMENTED",
    branch: "runtime",
    inputs: "IndexedDB breadcrumbs, sandboxed tools",
    outputs: "GPX 1.1 export, safety-refusal answers",
    summary: "Offline-resilient route persistence and deterministic tool-calling.",
  },
];

const STATUS_STYLE: Record<
  PipelineStage["status"],
  { dot: string; text: string }
> = {
  VERIFIED: { dot: "bg-[#4ca379]", text: "text-[#4ca379]" },
  IMPLEMENTED: { dot: "bg-[#6ba3be]", text: "text-[#6ba3be]" },
  EXPERIMENTAL: { dot: "bg-[#d49b42]", text: "text-[#d49b42]" },
  BLOCKED: { dot: "bg-[#c95b4b]", text: "text-[#c95b4b]" },
};

export function OverviewWorkspace({
  onNavigate,
}: {
  onNavigate: (ws: WorkspaceId) => void;
}) {
  const { data: studyRegions } = useStudyRegionsQuery();
  const [selectedStage, setSelectedStage] = useState<PipelineStage>(
    PIPELINE_STAGES[5]
  );

  const totalScenes = (studyRegions || []).reduce(
    (acc, r) => acc + r.scene_count,
    0
  );

  return (
    <div className="space-y-8">
      {/* Research-Oriented Header + 4 Summary Blocks */}
      <section className="space-y-5">
        <div className="border-b border-[#ebe8e0]/10 pb-4">
          <h1 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#4ca379]">
            Scientific Details
          </h1>
          <p className="text-xl sm:text-2xl font-bold tracking-tight text-[#f2efe9] mt-1">
            Model architecture, data provenance, validation, and system limitations.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-b border-[#ebe8e0]/10 pb-6">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#787770]">
              Model Status
            </span>
            <div className="mt-1 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#d49b42]" />
              <span className="text-sm font-bold text-[#d49b42]">EXPERIMENTAL</span>
            </div>
            <p className="text-[11px] font-mono text-[#a8a69e] mt-0.5">
              34.62% Acc · 0.1326 Macro-F1
            </p>
          </div>

          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#787770]">
              Training
            </span>
            <div className="mt-1 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#c95b4b]" />
              <span className="text-sm font-bold text-[#c95b4b]">BLOCKED</span>
            </div>
            <p className="text-[11px] font-mono text-[#a8a69e] mt-0.5">
              LabelSufficiencyGate
            </p>
          </div>

          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#787770]">
              Dataset
            </span>
            <div className="mt-1 text-sm font-bold font-mono text-[#f2efe9]">
              562 labels / 9 strips
            </div>
            <p className="text-[11px] text-[#a8a69e] mt-0.5">
              156 locked spatial-buffer test
            </p>
          </div>

          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#787770]">
              Study Regions
            </span>
            <div className="mt-1 text-sm font-bold font-mono text-[#f2efe9]">
              {studyRegions?.length || 4} regions ({totalScenes || 17} scenes)
            </div>
            <p className="text-[11px] text-[#a8a69e] mt-0.5">
              Manali, Munsyari, Darjeeling, Ooty
            </p>
          </div>
        </div>
      </section>

      {/* Structured 10-Stage Scientific Workflow */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#a8a69e]">
            End-to-End Scientific Architecture (10 Stages)
          </h2>
          <span className="text-[11px] text-[#787770]">
            Select any stage to inspect inputs, outputs, and verification status
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[#ebe8e0]/10 rounded-xl overflow-hidden bg-[#181a17]/60">
          {PIPELINE_STAGES.map((st) => {
            const active = selectedStage.id === st.id;
            const style = STATUS_STYLE[st.status];
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStage(st)}
                className={`text-left p-3.5 border-b border-r border-[#ebe8e0]/[0.08] transition-colors ${
                  active
                    ? "bg-[#20231f] border-l-2 border-l-[#4ca379]"
                    : "hover:bg-[#20231f]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono text-[11px] text-[#787770]">
                    {st.num}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono">
                    <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                    <span className={style.text}>{st.status}</span>
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#f2efe9]">
                  {st.title}
                </div>
                <div className="text-[10px] font-mono text-[#787770] mt-1">
                  {st.branch === "offline" ? "Offline Dev" : "Runtime"}
                </div>
              </button>
            );
          })}
        </div>

        {/* Stage Inspector */}
        <div className="glass-panel rounded-xl p-4 text-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#ebe8e0]/10">
            <span className="font-semibold text-[#f2efe9]">
              {selectedStage.num} · {selectedStage.title}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono">
              <span
                className={`w-1.5 h-1.5 rounded-full ${STATUS_STYLE[selectedStage.status].dot}`}
              />
              <span className={STATUS_STYLE[selectedStage.status].text}>
                {selectedStage.status}
              </span>
            </span>
          </div>
          <p className="text-[#a8a69e] leading-relaxed">{selectedStage.summary}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-[11px] text-[#a8a69e]">
            <div>
              <strong className="text-[#f2efe9]">Inputs:</strong>{" "}
              {selectedStage.inputs}
            </div>
            <div>
              <strong className="text-[#f2efe9]">Outputs:</strong>{" "}
              {selectedStage.outputs}
            </div>
          </div>
        </div>
      </section>

      {/* Compact Workspace Jump Links */}
      <div className="flex flex-wrap items-center gap-4 py-3 border-y border-[#ebe8e0]/10 text-xs">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#787770]">
          Inspect Surfaces:
        </span>
        {(
          [
            { id: "terrain", label: "Explore Terrain" },
            { id: "suitability", label: "AHP Suitability" },
            { id: "gps", label: "Offline GPS" },
            { id: "assistant", label: "Alpine AI" },
          ] as { id: WorkspaceId; label: string }[]
        ).map((link) => (
          <button
            key={link.id}
            type="button"
            onClick={() => onNavigate(link.id)}
            className="inline-flex items-center gap-1 text-[#a8a69e] hover:text-[#4ca379] transition-colors"
          >
            {link.label}
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        ))}
      </div>

      {/* Scientific Limitations & System Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard
          title="Key Scientific Limitations"
          icon={<AlertTriangle className="w-4 h-4 text-[#d49b42]" />}
        >
          <ul className="list-disc list-inside space-y-2 text-xs text-[#a8a69e] leading-relaxed">
            <li>
              Phase 6.4 checkpoint is <strong className="text-[#d49b42]">EXPERIMENTAL</strong>{" "}
              (34.62% acc, 10.59% snow precision, 90.00% snow recall) and shows snow-class dominance.
            </li>
            <li>
              Full 6-class supervised training is blocked by{" "}
              <span className="font-mono text-[#f2efe9]">LabelSufficiencyGate</span>.
            </li>
            <li>
              10-year climate baselines exist only for AHP corridors (Manali, Solang Valley, Rohtang Pass, Leh-Manali), not Munsyari/Darjeeling/Ooty.
            </li>
            <li>
              PlanetScope imagery is © Planet Labs PBC (internal research display only; redistribution prohibited).
            </li>
          </ul>
        </GlassCard>

        <GlassCard
          title="System & Compute Diagnostics"
          subtitle="FastAPI Engine Readiness & Hardware Telemetry"
          icon={<Server className="w-4 h-4 text-[#6ba3be]" />}
        >
          <SystemStatusPanel />
        </GlassCard>
      </div>
    </div>
  );
}
