"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, MapPin, Satellite } from "lucide-react";
import { SearchableRegionSelect } from "@/components/controls/SearchableRegionSelect";
import { useStudyRegionsQuery } from "@/lib/queries";
import { useAlpineStore } from "@/lib/store";

export function RegionSelectorBar() {
  const studyRegionId = useAlpineStore((s) => s.studyRegionId);
  const selectedSceneId = useAlpineStore((s) => s.selectedSceneId);
  const setStudyRegion = useAlpineStore((s) => s.setStudyRegion);
  const setSelectedScene = useAlpineStore((s) => s.setSelectedScene);
  const setRegion = useAlpineStore((s) => s.setRegion);

  const { data: studyRegions } = useStudyRegionsQuery();
  const [sceneOpen, setSceneOpen] = useState(false);

  const activeStudyRegion = studyRegions?.find(
    (r) => r.region_id === studyRegionId
  );
  const scenes = activeStudyRegion?.scenes || [];
  const activeScene =
    scenes.find((s) => s.scene_id === selectedSceneId) || scenes[0];

  return (
    <div className="border-y border-[#ebe8e0]/10 bg-[#181a17]/75 px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 sm:gap-4 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-[#4ca379] shrink-0" />
          <div className="w-56 sm:w-64">
            <SearchableRegionSelect
              regions={studyRegions || []}
              value={studyRegionId}
              onChange={(rid) => {
                setStudyRegion(rid);
                if (rid === "Manali") setRegion("Manali");
              }}
            />
          </div>
        </div>

        {activeStudyRegion && (
          <div className="hidden lg:flex items-center gap-3 text-[11px] text-[#a8a69e]">
            <span className="text-[#ebe8e0]/15">|</span>
            <span>{activeStudyRegion.state}</span>
            <span className="text-[#ebe8e0]/15">|</span>
            <span className="font-mono text-[#f2efe9]">
              {activeStudyRegion.elevation_m} m
            </span>
            <span className="text-[#ebe8e0]/15">|</span>
            <span className="font-mono">
              {activeStudyRegion.center.lat.toFixed(4)}°N{" "}
              {activeStudyRegion.center.lon.toFixed(4)}°E
            </span>
          </div>
        )}
      </div>

      <div className="relative flex items-center gap-3 text-[11px]">
        {activeScene && (
          <span className="hidden sm:inline font-mono text-[#a8a69e]">
            {activeScene.acquisition_date} · PLANETSCOPE {activeScene.bands}B
          </span>
        )}

        <button
          type="button"
          onClick={() => setSceneOpen((v) => !v)}
          aria-expanded={sceneOpen}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#20231f] hover:bg-[#272b26] border border-[#ebe8e0]/15 px-3 py-1.5 text-xs font-mono text-[#f2efe9] transition-colors"
        >
          <Satellite className="w-3.5 h-3.5 text-[#6ba3be]" />
          <span>{selectedSceneId || activeScene?.scene_id || "Default"}</span>
          {sceneOpen ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#a8a69e]" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#a8a69e]" />
          )}
        </button>

        {sceneOpen && (
          <div className="absolute right-0 top-full mt-2 w-80 z-30 rounded-xl bg-[#181a17] border border-[#ebe8e0]/15 p-3.5 shadow-2xl space-y-2 animate-alpine-in">
            <label
              htmlFor="compact-scene-select"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a8a69e]"
            >
              Acquisition Scene
            </label>
            <select
              id="compact-scene-select"
              value={selectedSceneId || ""}
              onChange={(e) => {
                setSelectedScene(e.target.value || null);
                setSceneOpen(false);
              }}
              className="w-full rounded-lg bg-[#111210] border border-[#ebe8e0]/15 px-3 py-2 text-xs text-[#f2efe9] focus:outline-none focus:border-[#4ca379]"
            >
              <option value="">Default Scene ({scenes[0]?.scene_id || "—"})</option>
              {scenes.map((sc) => (
                <option key={sc.scene_id} value={sc.scene_id}>
                  {sc.scene_id} · {sc.acquisition_date} ({sc.bands}b
                  {sc.has_udm2 ? ", UDM2" : ""}
                  {sc.asset_type === "superdove_strip" ? ", strip" : ""})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#787770]">
              Select a PlanetScope composite or SuperDove strip from the canonical registry.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
