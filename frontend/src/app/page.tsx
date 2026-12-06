"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Mountain, TreePine } from "lucide-react";

type VisualTheme = "mountain" | "forest";

export default function LandingPage() {
  const [theme, setTheme] = useState<VisualTheme>("mountain");

  return (
    <main className="relative h-screen w-full flex flex-col items-center justify-center overflow-hidden bg-black text-white select-none">
      {/* Live Video Background */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <video
          key={theme}
          autoPlay
          loop
          muted
          playsInline
          className="absolute min-w-full min-h-full object-cover top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-80 transition-opacity duration-700"
        >
          <source src={`/${theme}.mp4`} type="video/mp4" />
        </video>

        {/* Vignette and bottom gradient for text readability */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_0%,_rgba(0,0,0,0.5)_100%)] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/30 pointer-events-none" />
      </div>

      {/* Navbar */}
      <nav className="absolute top-0 w-full z-20 px-8 py-8 flex justify-between items-center pointer-events-auto">
        <div className="flex items-center gap-2">
          <span className="font-extrabold text-xl tracking-tight text-white drop-shadow-md">
            Alpine co.
          </span>
        </div>
        <Link
          href="/explore"
          className="text-sm font-bold bg-black text-white border border-white/20 px-6 py-2.5 rounded-full hover:bg-white hover:text-black transition-all"
        >
          Launch App
        </Link>
      </nav>

      {/* Hero Content */}
      <div className="z-10 flex flex-col items-center justify-center text-center px-4 pointer-events-auto mt-[-5vh] animate-alpine-in">
        <h1 className="text-7xl md:text-[10rem] font-bold tracking-tighter text-white mb-4 drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)]">
          Nature.
        </h1>

        <Link
          href="/explore"
          className="group flex items-center justify-center gap-3 bg-white/10 backdrop-blur-md border border-white/20 text-white px-8 py-3.5 rounded-full font-semibold text-lg hover:bg-white hover:text-black transition-all duration-500 mt-8 shadow-2xl"
        >
          Analyze Terrain
          <ArrowRight className="group-hover:translate-x-1 transition-transform" size={18} />
        </Link>
      </div>

      {/* Background Toggle Controls (Visual Themes Only — Forest = Future Scope) */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-black/40 backdrop-blur-md border border-white/10 p-1.5 rounded-full pointer-events-auto shadow-xl">
        <button
          type="button"
          onClick={() => setTheme("mountain")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-300 ${
            theme === "mountain"
              ? "bg-white text-black shadow-lg scale-105"
              : "text-white/60 hover:text-white"
          }`}
        >
          <Mountain size={16} /> Mountain
        </button>
        <button
          type="button"
          onClick={() => setTheme("forest")}
          title="Visual theme only — forest analytics are future scope"
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-300 ${
            theme === "forest"
              ? "bg-white text-black shadow-lg scale-105"
              : "text-white/60 hover:text-white"
          }`}
        >
          <TreePine size={16} /> Forest
        </button>
      </div>

      {/* Decorative bottom corner elements */}
      <div className="absolute bottom-10 left-10 z-20 flex items-baseline text-white pointer-events-none">
        <span className="text-4xl font-bold leading-none">2.0</span>
        <span className="text-sm font-medium opacity-70 ml-1">/ VER</span>
      </div>

      <div className="absolute bottom-10 right-10 z-20 flex gap-6 text-sm font-bold text-white transition-opacity pointer-events-none">
        <span>Webflow.</span>
        <span>Satellite.</span>
        <span>AHP.</span>
      </div>
    </main>
  );
}
