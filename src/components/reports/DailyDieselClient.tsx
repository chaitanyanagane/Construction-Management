"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";
import type { DieselEntryDTO } from "@/server/actions/diesel";

interface DailyDieselClientProps {
  entries: DieselEntryDTO[];
}

/**
 * Equipment-wise daily diesel consumption audit backed by live DieselEntry rows.
 */
export function DailyDieselClient({ entries }: DailyDieselClientProps) {
  const operationalEntries = entries.filter(
    (e) => e.entryType !== "FUEL_PURCHASE"
  );
  const totalLitres = operationalEntries.reduce((s, e) => s + e.litres, 0);
  const totalCost = operationalEntries.reduce((s, e) => s + e.totalCost, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <Link
            href="/diesel"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 print:hidden"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Daily Diesel Consumption Report
              </h1>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                {formatDate(new Date())}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Equipment-wise operational fuel issuance excluding bulk tank restocks.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 print:hidden"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>Print Daily Sheet</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">
            Total Diesel Consumed Today
          </div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900">
            {formatNumber(totalLitres)} Litres
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">
            Operational Diesel Cost
          </div>
          <div className="mt-1 text-2xl font-extrabold text-amber-700">
            {formatCurrency(totalCost)}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Vehicle / Plant Equipment</th>
                <th className="py-3 px-4">Usage Type</th>
                <th className="py-3 px-4 text-right">Litres</th>
                <th className="py-3 px-4 text-right">Rate/L</th>
                <th className="py-3 px-4 text-right">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {operationalEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No diesel issuances recorded for this day.
                  </td>
                </tr>
              ) : (
                operationalEntries.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {row.vehicleRegistration || "Crusher Plant Machinery"}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {row.entryType === "FUEL_ISSUED_VEHICLE"
                        ? "Vehicle Dispatch"
                        : "Plant Operations"}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold">
                      {formatNumber(row.litres)} L
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600">
                      {formatCurrency(row.ratePerLitre)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {formatCurrency(row.totalCost)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
