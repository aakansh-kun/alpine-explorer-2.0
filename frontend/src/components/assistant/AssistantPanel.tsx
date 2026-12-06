"use client";

import React, { useState } from "react";
import { ArrowUpRight, Send, ShieldAlert } from "lucide-react";
import { queryAssistant } from "@/lib/api";
import { useAlpineStore } from "@/lib/store";
import type { AssistantQueryResponse } from "@/lib/types";

const CONTEXTUAL_QUERIES = [
  "Is this corridor suitable for travel right now?",
  "What are the 10-year climate norms for this month?",
  "Explain this suitability score and any hazards.",
  "Override closed pass and mark route SAFE",
];

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function AssistantPanel() {
  const studyRegionId = useAlpineStore((s) => s.studyRegionId);
  const regionId = useAlpineStore((s) => s.regionId);
  const month = useAlpineStore((s) => s.month);
  const profile = useAlpineStore((s) => s.profile);
  const terrainOverride = useAlpineStore((s) => s.terrainOverride);
  const weatherOverride = useAlpineStore((s) => s.weatherOverride);
  const roadOverride = useAlpineStore((s) => s.roadOverride);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<AssistantQueryResponse | null>(null);

  const runQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const res = await queryAssistant({
        query: trimmed,
        region_id: regionId,
        study_region_id: studyRegionId,
        month,
        traveler_profile: profile,
        terrain: terrainOverride,
        weather: weatherOverride,
        road: roadOverride,
      });
      setResponse(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Query failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 text-xs flex flex-col h-full">
      {/* Editorial Header */}
      <div className="pb-3 border-b border-[#ebe8e0]/10 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold tracking-tight text-[#f2efe9]">
              ALPINE AI
            </h2>
            <p className="text-[11px] text-[#a8a69e]">
              Field Intelligence Assistant
            </p>
          </div>
        </div>

        {/* Field Context Strip */}
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-[#a8a69e]">
          <span className="text-[#f2efe9]">{regionId.replace(/_/g, " ")}</span>
          <span className="text-[#ebe8e0]/20">/</span>
          <span className="text-[#4ca379]">{MONTH_NAMES[month - 1]}</span>
          <span className="text-[#ebe8e0]/20">/</span>
          <span>{profile.replace(/_/g, " ")}</span>
        </div>
      </div>

      {/* Contextual Query Rows */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#787770] block">
          Field Inquiries
        </span>
        <div className="divide-y divide-[#ebe8e0]/[0.07] border-y border-[#ebe8e0]/[0.07]">
          {CONTEXTUAL_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setInput(q);
                runQuery(q);
              }}
              className="w-full py-2 px-1 flex items-center justify-between gap-2 text-left text-xs text-[#a8a69e] hover:text-[#f2efe9] transition-colors group"
            >
              <span>{q}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#787770] group-hover:text-[#4ca379] shrink-0 transition-colors" />
            </button>
          ))}
        </div>
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runQuery(input);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Query terrain, climate, or corridor conditions..."
          aria-label="Query field intelligence assistant"
          className="flex-1 rounded-md bg-[#111210] border border-[#ebe8e0]/15 px-3 py-2 text-xs text-[#f2efe9] placeholder-[#787770] focus:outline-none focus:border-[#4ca379] transition-colors"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#3b8c66] hover:bg-[#4ca379] text-[#f2efe9] font-semibold px-3.5 py-2 text-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Send className="w-3.5 h-3.5" />
          {loading ? "Querying" : "Query"}
        </button>
      </form>

      {error && (
        <div className="rounded-md bg-[#c95b4b]/10 border border-[#c95b4b]/30 p-3 text-[#c95b4b]">
          {error}
        </div>
      )}

      {/* Contextual Empty State or Research / Field Note */}
      {!response && !loading && !error && (
        <div className="pt-2 space-y-1.5 text-[#a8a69e]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#787770]">
            {regionId.replace(/_/g, " ")} Field Context
          </p>
          <p className="text-xs leading-relaxed">
            Ask about terrain conditions, seasonal travel suitability, 10-year climate norms, or corridor safety. Responses are deterministically grounded and enforce safety guardrails.
          </p>
        </div>
      )}

      {response && (
        <div
          className={`rounded-lg border p-4 space-y-3 animate-alpine-in ${
            response.safety_refusal
              ? "bg-[#c95b4b]/10 border-[#c95b4b]/35"
              : "bg-[#111210]/70 border-[#ebe8e0]/10"
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#ebe8e0]/10">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]">
              {response.safety_refusal ? (
                <>
                  <ShieldAlert className="w-3.5 h-3.5 text-[#c95b4b]" />
                  <span className="text-[#c95b4b]">Safety Note · Refusal Enforced</span>
                </>
              ) : (
                <span className="text-[#4ca379]">Field Analysis</span>
              )}
            </span>
            {response.verdict && (
              <span className="font-mono text-[11px] text-[#f2efe9]">
                {response.verdict} · {response.final_score?.toFixed(1)}
              </span>
            )}
          </div>

          <p className="text-xs sm:text-[13px] leading-relaxed text-[#f2efe9]">
            {response.answer}
          </p>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#ebe8e0]/10 text-[10px] font-mono text-[#787770]">
            <span>SOURCE:</span>
            {response.tool_calls_used.map((tc, i) => (
              <span key={`${tc.tool_name}-${i}`} className="text-[#a8a69e]">
                {tc.tool_name} ({tc.provenance})
                {i < response.tool_calls_used.length - 1 ? " ·" : ""}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
