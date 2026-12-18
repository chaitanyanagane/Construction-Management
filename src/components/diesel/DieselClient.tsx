"use client";
import React from "react";
import Link from "next/link";
import { Plus, Fuel, BarChart3 } from "lucide-react";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { useDiesel, type DieselClientProps } from "./useDiesel";
/** Render the Diesel workflow. */
export function DieselClient(props: DieselClientProps) {
  const {
    entries,
    summary,
    setPage,
    showAddModal,
    setShowAddModal,
    entryType,
    setEntryType,
    vehicleId,
    setVehicleId,
    date,
    setDate,
    litres,
    setLitres,
    ratePerLitre,
    setRatePerLitre,
    notes,
    setNotes,
    error,
    setError,
    isPending,
    handleRecord,
    page,
    total,
    vehicles,
    PAGE_SIZE,
  } = useDiesel(props);
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Diesel Tank Stock &amp; Fuel Consumption
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track bulk fuel purchases separately from vehicle/plant issuances without double-counting.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/reports/daily-diesel"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Daily Report</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            <span>Log Diesel Entry</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Fuel Consumed (Issued)</div>
          <div className="mt-1 text-xl font-extrabold text-amber-700">
            {formatCurrency(summary.consumedExpense)}
          </div>
          <div className="text-xs text-slate-500">{formatNumber(summary.consumedLitres)} Litres consumed</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Bulk Tank Purchases</div>
          <div className="mt-1 text-xl font-extrabold text-blue-700">{formatCurrency(summary.purchaseSpend)}</div>
          <div className="text-xs text-slate-500">{formatNumber(summary.purchasedLitres)} Litres stocked</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Estimated Tank Stock</div>
          <div className="mt-1 text-xl font-extrabold text-emerald-700">
            {formatNumber(summary.netTankStockLitres)} L
          </div>
          <div className="text-xs text-slate-500">Purchases minus plant &amp; vehicle issues</div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Entry Type</th>
                <th className="py-3 px-4">Vehicle / Asset</th>
                <th className="py-3 px-4 text-right">Litres</th>
                <th className="py-3 px-4 text-right">Rate</th>
                <th className="py-3 px-4 text-right">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No diesel logs recorded yet.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-slate-600">{formatDate(entry.date)}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        <Fuel className="h-3 w-3 text-amber-600" />
                        {entry.entryType.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {entry.vehicleRegistration ||
                        (entry.entryType === "FUEL_PURCHASE"
                          ? "Main Diesel Tank"
                          : "Crusher Plant DG / Machinery")}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold">{formatNumber(entry.litres)} L</td>
                    <td className="py-3 px-4 text-right text-slate-600">{formatCurrency(entry.ratePerLitre)}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {formatCurrency(entry.totalCost)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <PaginationControls page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={setPage} />
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleRecord}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <h2 className="text-sm font-bold text-slate-900">Record Diesel Transaction</h2>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Transaction Type</label>
              <select
                value={entryType}
                onChange={(e) =>
                  setEntryType(e.target.value as "FUEL_PURCHASE" | "FUEL_ISSUED_VEHICLE" | "FUEL_ISSUED_PLANT")
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="FUEL_ISSUED_VEHICLE">Issued to Vehicle / Tipper</option>
                <option value="FUEL_ISSUED_PLANT">Issued to Crusher Plant / DG</option>
                <option value="FUEL_PURCHASE">Bulk Diesel Tank Purchase</option>
              </select>
            </div>
            {entryType === "FUEL_ISSUED_VEHICLE" && (
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vehicle</label>
                <select
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="">Unassigned Vehicle</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.registrationNumber} ({v.vehicleType})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Litres</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={litres || ""}
                  onChange={(e) => setLitres(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Rate/L (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={ratePerLitre}
                  onChange={(e) => setRatePerLitre(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Notes / Odometer (Optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Morning shift fill-up"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-lg bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isPending ? "Saving..." : "Log Diesel"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
