import React from "react";
import { Mountain } from "lucide-react";

interface CrusherBannerProps {
  businessName?: string;
  tagline?: string;
  location?: string;
}

/**
 * Restrained Stone Crusher header banner featuring subtle aggregate/quarry vector imagery.
 */
export function CrusherBanner({
  businessName = "Salunkhe Stone Crusher & M-Sand Plant",
  tagline = "High-Grade Basalt Aggregates • 10mm, 20mm, 40mm, GSB & Manufactured Sand",
  location = "Crushing Unit 1 • Maharashtra, India",
}: CrusherBannerProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-[#1e293b] to-slate-900 p-5 sm:p-7 text-white shadow-md border border-slate-800 print:hidden">
      {/* Subtle aggregate texture overlay */}
      <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:16px_16px]" />

      {/* Restrained stone crusher & aggregate stockpile silhouette */}
      <svg
        aria-hidden="true"
        viewBox="0 0 420 140"
        className="pointer-events-none absolute right-0 bottom-0 h-full w-auto opacity-15 text-blue-300"
        fill="currentColor"
      >
        <path d="M120 140L195 45L265 140H120Z" />
        <path d="M220 140L295 30L385 140H220Z" fillOpacity="0.7" />
        <path d="M310 140L370 68L420 140H310Z" fillOpacity="0.5" />
        <circle cx="95" cy="95" r="14" fillOpacity="0.45" />
        <circle cx="72" cy="118" r="10" fillOpacity="0.35" />
        <circle cx="116" cy="122" r="8" fillOpacity="0.35" />
      </svg>

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-blue-300 border border-blue-400/30 uppercase">
              <Mountain className="h-3 w-3" />
              Heavy Aggregate Operations
            </span>
          </div>

          <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white uppercase">
            {businessName}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 font-medium">{tagline}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="w-full md:w-auto rounded-lg bg-slate-800/85 px-3.5 py-2 border border-slate-700/60 backdrop-blur-xs text-left md:text-right">
            <div className="text-[10px] uppercase font-semibold text-slate-400">Plant Status</div>
            <div className="text-xs font-bold text-emerald-400">Primary &amp; Cone Crushing ON</div>
            <div className="text-[10px] text-slate-400">{location}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
