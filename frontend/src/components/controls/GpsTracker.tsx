"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Play,
  Square,
  Trash2,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import {
  clearBreadcrumbs,
  loadBreadcrumbs,
  saveBreadcrumb,
  serializeGpx11,
  type GpsBreadcrumb,
} from "@/lib/offline_gps";
import { useAlpineStore } from "@/lib/store";

const SIMULATED_STEP_OFFSET = 0.0025;

export function GpsTracker() {
  const gpsPoints = useAlpineStore((s) => s.gpsPoints);
  const studyRegionId = useAlpineStore((s) => s.studyRegionId);
  const setGpsPoints = useAlpineStore((s) => s.setGpsPoints);
  const addGpsPoint = useAlpineStore((s) => s.addGpsPoint);
  const clearGpsPoints = useAlpineStore((s) => s.clearGpsPoints);

  const [tracking, setTracking] = useState(false);
  const [backgroundWarning, setBackgroundWarning] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showDevControls, setShowDevControls] = useState(false);
  const watchIdRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const sessionIdRef = useRef<string>(`trk-${Date.now()}`);

  useEffect(() => {
    loadBreadcrumbs().then((saved) => {
      if (saved.length > 0) setGpsPoints(saved);
    });
  }, [setGpsPoints]);

  useEffect(() => {
    const onVisibility = () => {
      if (tracking && document.visibilityState === "hidden") {
        setBackgroundWarning(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [tracking]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && "geolocation" in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => undefined);
      }
    };
  }, []);

  const startTracking = async () => {
    if (!("geolocation" in navigator)) {
      setStatusMessage(
        "Browser Geolocation API unavailable — use Simulation for desktop testing."
      );
      return;
    }

    setStatusMessage(null);
    setBackgroundWarning(false);
    setTracking(true);

    if ("wakeLock" in navigator) {
      try {
        wakeLockRef.current = await navigator.wakeLock.request("screen");
      } catch {
        // WakeLock optional; visibilitychange warning still guards backgrounding
      }
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const point: GpsBreadcrumb = {
          session_id: sessionIdRef.current,
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          altitude_m: pos.coords.altitude,
          accuracy_m: pos.coords.accuracy,
          timestamp: new Date(pos.timestamp).toISOString(),
        };
        const saved = await saveBreadcrumb(point);
        addGpsPoint(saved);
      },
      (err) => {
        setStatusMessage(`Geolocation error (${err.code}): ${err.message}`);
        setTracking(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  };

  const stopTracking = () => {
    if (watchIdRef.current !== null && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => undefined);
      wakeLockRef.current = null;
    }
    setTracking(false);
  };

  const handleSimulatedStep = async () => {
    const last = gpsPoints[gpsPoints.length - 1];
    const baseLat = last ? last.lat : 32.2396;
    const baseLon = last ? last.lon : 77.1887;
    const point: GpsBreadcrumb = {
      session_id: sessionIdRef.current,
      lat: Number((baseLat + SIMULATED_STEP_OFFSET).toFixed(6)),
      lon: Number((baseLon + SIMULATED_STEP_OFFSET * 0.8).toFixed(6)),
      altitude_m: last?.altitude_m ? last.altitude_m + 18 : 2050,
      accuracy_m: 5.0,
      timestamp: new Date().toISOString(),
    };
    const saved = await saveBreadcrumb(point);
    addGpsPoint(saved);
    setStatusMessage("Recorded simulated GPS breadcrumb to IndexedDB.");
  };

  const handleExportGpx = () => {
    const xml = serializeGpx11(gpsPoints, `${studyRegionId} Offline Track`);
    const blob = new Blob([xml], { type: "application/gpx+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${studyRegionId.toLowerCase()}_track.gpx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = async () => {
    await clearBreadcrumbs();
    clearGpsPoints();
    setStatusMessage("Cleared offline GPS track.");
  };

  const latestPoint = gpsPoints.length > 0 ? gpsPoints[gpsPoints.length - 1] : null;

  return (
    <div className="glass-panel rounded-xl p-5 space-y-5 text-xs">
      {/* Header + Primary Utilitarian Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#ebe8e0]/10">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a8a69e]">
              Offline Navigation
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  tracking ? "bg-[#4ca379]" : "bg-[#787770]"
                }`}
              />
              <span className={tracking ? "text-[#4ca379]" : "text-[#a8a69e]"}>
                {tracking ? "Recording" : "Standby"}
              </span>
            </span>
          </div>
          <p className="text-sm font-medium text-[#f2efe9]">
            <span className="font-mono">{gpsPoints.length}</span>{" "}
            {gpsPoints.length === 1 ? "waypoint" : "waypoints"} recorded
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!tracking ? (
            <button
              type="button"
              onClick={startTracking}
              className="inline-flex items-center gap-2 rounded-md bg-[#3b8c66] hover:bg-[#4ca379] text-[#f2efe9] font-semibold px-4 py-2 text-xs uppercase tracking-wider transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Start Tracking
            </button>
          ) : (
            <button
              type="button"
              onClick={stopTracking}
              className="inline-flex items-center gap-2 rounded-md bg-[#c95b4b]/20 hover:bg-[#c95b4b]/30 border border-[#c95b4b]/40 text-[#f2efe9] font-semibold px-4 py-2 text-xs uppercase tracking-wider transition-colors"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop Tracking
            </button>
          )}

          <button
            type="button"
            disabled={gpsPoints.length === 0}
            onClick={handleExportGpx}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#20231f] hover:bg-[#272b26] border border-[#ebe8e0]/15 px-3.5 py-2 text-xs font-medium text-[#f2efe9] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5 text-[#6ba3be]" />
            Export GPX
          </button>

          <button
            type="button"
            disabled={gpsPoints.length === 0}
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-md bg-transparent hover:bg-[#20231f] border border-[#ebe8e0]/10 px-3.5 py-2 text-xs font-medium text-[#a8a69e] hover:text-[#f2efe9] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Track
          </button>

          <button
            type="button"
            onClick={() => setShowDevControls((v) => !v)}
            aria-expanded={showDevControls}
            className="inline-flex items-center gap-1.5 rounded-md bg-transparent hover:bg-[#20231f] border border-[#ebe8e0]/10 px-3 py-2 text-[11px] font-medium text-[#a8a69e] transition-colors"
          >
            <Wrench className="w-3.5 h-3.5" />
            Simulation
            {showDevControls ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Latest Position & Route State */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#787770] block">
            Latest Position
          </span>
          <span className="font-mono text-xs text-[#f2efe9] mt-1 block">
            {latestPoint
              ? `${latestPoint.lat.toFixed(5)}°N ${latestPoint.lon.toFixed(5)}°E`
              : "Start tracking to record your route offline."}
          </span>
        </div>

        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#787770] block">
            Elevation
          </span>
          <span className="font-mono text-xs text-[#f2efe9] mt-1 block">
            {latestPoint?.altitude_m != null
              ? `${Math.round(latestPoint.altitude_m)} m`
              : "—"}
          </span>
        </div>

        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#787770] block">
            Storage
          </span>
          <span className="text-xs text-[#a8a69e] mt-1 block">
            IndexedDB offline route persistence
          </span>
        </div>
      </div>

      {/* Collapsible Developer / Simulation Controls */}
      {showDevControls && (
        <div className="rounded-md bg-[#111210] border border-[#ebe8e0]/10 p-3.5 flex flex-wrap items-center justify-between gap-3 animate-alpine-in">
          <span className="text-[11px] text-[#a8a69e]">
            Desktop testing control: appends a simulated GPS breadcrumb to IndexedDB.
          </span>
          <button
            type="button"
            onClick={handleSimulatedStep}
            className="rounded-md bg-[#20231f] hover:bg-[#272b26] border border-[#ebe8e0]/15 px-3 py-1.5 text-xs font-medium text-[#f2efe9] transition-colors"
          >
            + Simulated Step
          </button>
        </div>
      )}

      {/* Background Geolocation Guidance */}
      <div className="pt-3 border-t border-[#ebe8e0]/10 text-[11px] text-[#787770] flex items-start gap-2">
        <TriangleAlert className="w-3.5 h-3.5 text-[#d49b42] shrink-0 mt-0.5" />
        <span>
          Browsers throttle <span className="font-mono text-[#a8a69e]">watchPosition</span> when tabs are backgrounded or battery-saver is active. Keep screen active (WakeLock requested when supported) and export GPX regularly.
          {backgroundWarning && (
            <strong className="block text-[#d49b42] mt-1">
              Tab was backgrounded while tracking — verify recent breadcrumbs for gaps.
            </strong>
          )}
        </span>
      </div>

      {statusMessage && (
        <p className="text-[11px] text-[#4ca379] font-mono">{statusMessage}</p>
      )}
    </div>
  );
}
