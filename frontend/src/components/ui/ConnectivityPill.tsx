"use client";

import React from "react";
import { useHealthQuery } from "@/lib/queries";

export function ConnectivityPill() {
  const { data, isError, isLoading } = useHealthQuery();

  if (isLoading) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#787770]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#787770]" />
        Checking
      </span>
    );
  }

  if (isError || !data || data.status !== "HEALTHY") {
    return (
      <span
        title="Backend service unreachable"
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#d49b42]"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#d49b42]" />
        Offline
      </span>
    );
  }

  return (
    <span
      title={`System v${data.version} · Healthy`}
      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#a8a69e]"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#4ca379]" />
      Online
    </span>
  );
}
