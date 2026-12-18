"use client";

import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import React from "react";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { DieselEntryDTO } from "@/server/actions/diesel";
import type { DieselSummaryMetrics } from "@/server/services/dieselService";

interface MonthlyDieselClientProps {
  timezone?: string;
  entries: DieselEntryDTO[];
  summary: DieselSummaryMetrics;
}

/**
 * 30-day Diesel Tank & Consumption Reconciliation client backed by live entries.
 */
export function MonthlyDieselClient({ timezone, entries, summary }: MonthlyDieselClientProps) {
  const byDay = new Map<
    string,
    { date: string; vehicleLitres: number; plantLitres: number; purchaseLitres: number; cost: number }
  >();

  for (const e of entries) {
    const dayKey = getDayBoundsInTimezone(timezone, new Date(e.date)).dateLabel;
    const cur = byDay.get(dayKey) ?? {
      date: dayKey,
      vehicleLitres: 0,
      plantLitres: 0,
      purchaseLitres: 0,
      cost: 0,
    };
    if (e.entryType === "FUEL_ISSUED_VEHICLE") {
      cur.vehicleLitres += e.litres;
      cur.cost += e.totalCost;
    } else if (e.entryType === "FUEL_ISSUED_PLANT") {
      cur.plantLitres += e.litres;
      cur.cost += e.totalCost;
    } else {
      cur.purchaseLitres += e.litres;
    }
    byDay.set(dayKey, cur);
  }

  const rows = Array.from(byDay.values()).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <Link href="/diesel" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 print:hidden">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Monthly Diesel Consumption &amp; Reconciliation
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              30-day vehicle vs plant consumption and tank stock reconciliation.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 print:hidden"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>Print Monthly Report</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Total Operational Consumption</div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">
            {formatNumber(summary.consumedLitres)} Litres
          </div>
          <div className="text-xs text-slate-500">
            Vehicles: {formatNumber(summary.vehicleConsumedLitres)} L • Plant:{" "}
            {formatNumber(summary.plantConsumedLitres)} L
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Operational Fuel Expense</div>
          <div className="mt-1 text-xl font-extrabold text-amber-700">
            {formatCurrency(summary.consumedExpense)}
          </div>
          <div className="text-xs text-slate-500">Excludes unissued tank restock</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">
            Bulk Purchases &amp; Net Tank Stock
          </div>
          <div className="mt-1 text-xl font-extrabold text-emerald-700">
            {formatNumber(summary.purchasedLitres)} L / Net {formatNumber(summary.netTankStockLitres)} L
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Vehicle Issued (L)</th>
                <th className="py-3 px-4 text-right">Plant Issued (L)</th>
                <th className="py-3 px-4 text-right">Bulk Purchased (L)</th>
                <th className="py-3 px-4 text-right">Operational Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No monthly diesel entries recorded yet.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.date} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{r.date}</td>
                    <td className="py-3 px-4 text-right">{formatNumber(r.vehicleLitres)} L</td>
                    <td className="py-3 px-4 text-right">{formatNumber(r.plantLitres)} L</td>
                    <td className="py-3 px-4 text-right text-blue-700 font-semibold">
                      {formatNumber(r.purchaseLitres)} L
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {formatCurrency(r.cost)}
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
