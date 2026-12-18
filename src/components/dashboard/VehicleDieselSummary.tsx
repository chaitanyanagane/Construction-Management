import React from "react";
import Link from "next/link";
import { Truck, Fuel } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";

export interface DieselSummaryData {
  totalLitresToday: number;
  totalCostToday: number;
  recentEntries: Array<{
    id: string;
    vehicleNumber: string;
    litres: number;
    cost: number;
    entryType: string;
    time: string;
  }>;
}

interface VehicleDieselSummaryProps {
  data: DieselSummaryData;
}

/**
 * Vehicle and Diesel summary component with daily & monthly reporting links.
 */
export function VehicleDieselSummary({ data }: VehicleDieselSummaryProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Fuel className="h-4 w-4 text-amber-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Vehicles &amp; Diesel Dispensation
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/reports/daily-diesel"
            className="text-[11px] font-semibold text-blue-600 hover:text-blue-700"
          >
            Daily
          </Link>
          <span className="text-slate-300">•</span>
          <Link
            href="/reports/monthly-diesel"
            className="text-[11px] font-semibold text-blue-600 hover:text-blue-700"
          >
            Monthly
          </Link>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 pb-3 border-b border-slate-100">
        <div className="rounded-lg bg-amber-50/70 p-3 border border-amber-100">
          <span className="text-[10px] font-bold text-amber-800 uppercase">
            Fuel Issued Today
          </span>
          <div className="mt-1 text-lg font-black text-amber-950">
            {formatNumber(data.totalLitresToday)}{" "}
            <span className="text-xs font-semibold">L</span>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/70">
          <span className="text-[10px] font-bold text-slate-600 uppercase">
            Fuel Cost Today
          </span>
          <div className="mt-1 text-lg font-black text-slate-900">
            {formatCurrency(data.totalCostToday)}
          </div>
        </div>
      </div>

      <div className="mt-3">
        <h4 className="text-[11px] font-bold uppercase text-slate-400 mb-2">
          Recent Refueling Records
        </h4>
        <div className="space-y-2">
          {data.recentEntries.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">
              No diesel logs recorded today.
            </p>
          ) : (
            data.recentEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between rounded-lg bg-slate-50/50 p-2 text-xs border border-slate-100"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Truck className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <div className="truncate">
                    <span className="font-bold text-slate-800">
                      {entry.vehicleNumber}
                    </span>
                    <span className="ml-1 text-[10px] text-slate-400">
                      ({entry.entryType})
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <div className="font-bold text-slate-900">
                    {entry.litres} L
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {formatCurrency(entry.cost)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
