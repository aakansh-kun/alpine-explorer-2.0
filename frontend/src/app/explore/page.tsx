"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useState } from "react";
import {
  Bot,
  Compass,
  Layers,
  Microscope,
  Mountain,
  Navigation,
} from "lucide-react";
import { AssistantPanel } from "@/components/assistant/AssistantPanel";
import { GpsTracker } from "@/components/controls/GpsTracker";
import { RegionSelectorBar } from "@/components/controls/RegionSelectorBar";
import { SimulationDrawer } from "@/components/controls/SimulationDrawer";
import {
  OverviewWorkspace,
  type WorkspaceId,
} from "@/components/overview/OverviewWorkspace";
import { SuitabilityWorkspace } from "@/components/suitability/SuitabilityWorkspace";
import { TerrainAnalysisWorkspace } from "@/components/terrain/TerrainAnalysisWorkspace";
import { ConnectivityPill } from "@/components/ui/ConnectivityPill";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { SkeletonLoader } from "@/components/ui/SkeletonLoader";
import { useAlpineStore } from "@/lib/store";

const MapViewer = dynamic(() => import("@/components/map/MapViewer"), {
  ssr: false,
  loading: () => <SkeletonLoader className="h-[clamp(420px,54vh,560px)] rounded-xl" />,
});

const NAV_ITEMS: { id: WorkspaceId; label: string; icon: React.ReactNode }[] = [
  { id: "terrain", label: "Explore", icon: <Layers className="w-3.5 h-3.5" /> },
  { id: "suitability", label: "Suitability", icon: <Compass className="w-3.5 h-3.5" /> },
  { id: "gps", label: "Navigate", icon: <Navigation className="w-3.5 h-3.5" /> },
  { id: "assistant", label: "Alpine AI", icon: <Bot className="w-3.5 h-3.5" /> },
  { id: "overview", label: "Scientific Details", icon: <Microscope className="w-3.5 h-3.5" /> },
];

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function ExploreAppPage() {
  const [workspace, setWorkspace] = useState<WorkspaceId>("terrain");

  const studyRegionId = useAlpineStore((s) => s.studyRegionId);
  const regionId = useAlpineStore((s) => s.regionId);
  const month = useAlpineStore((s) => s.month);

  const isNarrowReading = workspace === "suitability" || workspace === "overview";

  return (
    <div className="min-h-screen bg-topo-subtle text-[#f2efe9] flex flex-col">
      {/* Editorial Application Toolbar */}
      <header className="sticky top-0 z-30 border-b border-[#ebe8e0]/10 bg-[#111210]/95 backdrop-blur-md px-4 sm:px-6">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-4">
          {/* Left: Clean Understated Brand Mark */}
          <Link
            href="/"
            className="flex items-center gap-2.5 py-3.5 group hover:opacity-85 transition-opacity shrink-0"
          >
            <Mountain className="w-4 h-4 text-[#4ca379]" strokeWidth={1.75} />
            <span className="text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#f2efe9]">
              Alpine Explorer
            </span>
          </Link>

          {/* Center: Horizontal Editorial Navigation with Underline Indicator */}
          <nav
            aria-label="Primary application navigation"
            className="order-3 lg:order-2 w-full lg:w-auto flex items-center gap-6 overflow-x-auto border-t border-[#ebe8e0]/[0.06] lg:border-t-0"
          >
            {NAV_ITEMS.map((item) => {
              const active = workspace === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setWorkspace(item.id)}
                  className={`relative inline-flex items-center gap-1.5 py-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "text-[#f2efe9]"
                      : "text-[#a8a69e] hover:text-[#f2efe9]"
                  }`}
                >
                  <span className={active ? "text-[#4ca379]" : "text-[#787770]"}>
                    {item.icon}
                  </span>
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#4ca379]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Context + Subtle Status */}
          <div className="order-2 lg:order-3 flex items-center gap-3 py-3 shrink-0 text-xs">
            <span className="hidden sm:inline-flex items-center gap-2 text-[#a8a69e]">
              <span className="font-medium text-[#f2efe9]">
                {workspace === "suitability" || workspace === "assistant"
                  ? regionId.replace(/_/g, " ")
                  : studyRegionId}
              </span>
              <span className="text-[#ebe8e0]/20">/</span>
              <span>{MONTH_NAMES[month - 1]}</span>
            </span>
            <span className="hidden sm:inline text-[#ebe8e0]/15">|</span>
            <ConnectivityPill />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 py-5 ${
          isNarrowReading ? "max-w-[1220px]" : "max-w-[1400px]"
        }`}
      >
        {workspace === "terrain" && (
          <div className="space-y-4 animate-alpine-in">
            <RegionSelectorBar />
            <ErrorBoundary>
              <MapViewer heightClassName="h-[clamp(400px,54vh,560px)]" />
            </ErrorBoundary>
            <section className="pt-2">
              <TerrainAnalysisWorkspace />
            </section>
          </div>
        )}

        {workspace === "suitability" && <SuitabilityWorkspace />}

        {workspace === "gps" && (
          <div className="space-y-4 animate-alpine-in">
            <RegionSelectorBar />
            <ErrorBoundary>
              <MapViewer heightClassName="h-[clamp(380px,52vh,520px)]" />
            </ErrorBoundary>
            <section className="pt-2">
              <GpsTracker />
            </section>
          </div>
        )}

        {workspace === "assistant" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-alpine-in">
            <div className="lg:col-span-7">
              <ErrorBoundary>
                <MapViewer heightClassName="h-[clamp(380px,58vh,600px)]" />
              </ErrorBoundary>
            </div>
            <div className="lg:col-span-5">
              <div className="glass-panel rounded-xl p-5 h-full">
                <AssistantPanel />
              </div>
            </div>
          </div>
        )}

        {workspace === "overview" && (
          <div className="animate-alpine-in">
            <OverviewWorkspace onNavigate={setWorkspace} />
          </div>
        )}
      </main>

      <SimulationDrawer />
    </div>
  );
}
