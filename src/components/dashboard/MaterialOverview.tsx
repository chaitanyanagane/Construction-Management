import React from "react";
import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export interface MaterialItemSummary {
  id: string;
  name: string;
  code: string;
  unit: string;
  currentRate: number;
  stockStatus?: string;
}

interface MaterialOverviewProps {
  materials: MaterialItemSummary[];
}

/**
 * Generates a small aggregate visual thumbnail SVG matching stone grade coarseness.
 */
function AggregateThumbnail({ code }: { code: string }) {
  const isFine = code.includes("SAND") || code.includes("DUST");
  const isCoarse = code.includes("40") || code.includes("GSB");

  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-200/80 border border-slate-300/70 text-slate-600">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
        {isFine ? (
          <>
            <circle cx="7" cy="15" r="1.5" />
            <circle cx="12" cy="14" r="1.5" />
            <circle cx="17" cy="15" r="1.5" />
            <circle cx="9.5" cy="10" r="1.4" />
            <circle cx="14.5" cy="10" r="1.4" />
            <circle cx="12" cy="18" r="1.3" />
          </>
        ) : isCoarse ? (
          <>
            <polygon points="4,17 8,10 13,17" />
            <polygon points="11,17 16,8 21,17" opacity="0.8" />
          </>
        ) : (
          <>
            <polygon points="5,17 8,12 11,17" />
            <polygon points="10,16 14,9 18,16" opacity="0.85" />
            <polygon points="15,17 18,13 21,17" opacity="0.7" />
          </>
        )}
      </svg>
    </div>
  );
}

/**
 * Material Overview card showing product thumbnails, sizes, and active selling rates.
 */
export function MaterialOverview({ materials }: MaterialOverviewProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-blue-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Material Catalog &amp; Rates
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/rates"
            className="text-xs font-semibold text-slate-600 hover:text-blue-700"
          >
            Rates
          </Link>
          <Link
            href="/materials"
            className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            <span>Manage</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {materials.map((item) => (
          <Link
            key={item.id}
            href="/materials"
            className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 hover:border-blue-200 hover:bg-blue-50/30 transition-colors"
          >
            <AggregateThumbnail code={item.code} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase font-mono">
                  {item.code}
                </span>
                <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                  {item.unit}
                </span>
              </div>
              <div className="mt-0.5 text-xs font-bold text-slate-900 break-words">
                {item.name}
              </div>
              <div className="mt-1.5 text-sm font-extrabold text-blue-700">
                {formatCurrency(item.currentRate)}{" "}
                <span className="text-[10px] font-normal text-slate-500">
                  /{item.unit}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
