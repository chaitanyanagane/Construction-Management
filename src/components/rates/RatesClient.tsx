"use client";

import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import React, { useState } from "react";
import { TrendingUp, History, Edit3 } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { updateRateAction, type RateHistoryEntryDTO } from "@/server/actions/rates";
import type { MaterialDTO } from "@/server/actions/materials";

interface RatesClientProps {
  timezone?: string;
  initialActiveRates: RateHistoryEntryDTO[];
  initialHistory: RateHistoryEntryDTO[];
  materials: MaterialDTO[];
}

/**
 * Interactive aggregate rate management & non-overlapping effective period history.
 */
export function RatesClient({ timezone, initialActiveRates, initialHistory, materials }: RatesClientProps) {
  const [activeRates, setActiveRates] = useState<RateHistoryEntryDTO[]>(initialActiveRates);
  const [history, setHistory] = useState<RateHistoryEntryDTO[]>(initialHistory);

  const [selectedMaterialId, setSelectedMaterialId] = useState(materials[0]?.id ?? "");
  const [newRate, setNewRate] = useState<number>(materials[0]?.currentRate || 0);
  const [effectiveFrom, setEffectiveFrom] = useState(() => getDayBoundsInTimezone(timezone).dateLabel);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const openUpdateFor = (materialId: string, currentRate: number) => {
    setSelectedMaterialId(materialId);
    setNewRate(currentRate);
    setError(null);
    setShowModal(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    const res = await updateRateAction({
      materialId: selectedMaterialId,
      newRate,
      effectiveFrom,
    });

    setIsPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    const mat = materials.find((m) => m.id === selectedMaterialId);
    const createdEntry: RateHistoryEntryDTO = {
      id: res.data.id,
      materialId: selectedMaterialId,
      materialName: mat?.name ?? "Material",
      materialCode: mat?.code ?? "-",
      unit: mat?.unit ?? "Brass",
      rate: res.data.rate,
      effectiveFrom: getDayBoundsInTimezone(timezone, new Date(effectiveFrom)).start.toISOString(),
      effectiveTo: null,
    };

    if (effectiveFrom <= getDayBoundsInTimezone(timezone).dateLabel)
      setActiveRates([createdEntry, ...activeRates.filter((r) => r.materialId !== selectedMaterialId)]);
    setHistory([
      createdEntry,
      ...history.map((h) =>
        h.materialId === selectedMaterialId && h.effectiveTo === null
          ? { ...h, effectiveTo: createdEntry.effectiveFrom }
          : h,
      ),
    ]);
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Material Selling Rates &amp; Revision History
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Set effective dates for aggregate prices. Rate revisions never alter issued invoices.
          </p>
        </div>

        {materials.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const first = materials[0];
              openUpdateFor(first.id, first.currentRate);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
          >
            <Edit3 className="h-4 w-4" />
            <span>Revise Material Rate</span>
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Active Rate Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeRates.length === 0 ? (
          <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
            No active material rates recorded yet.
          </div>
        ) : (
          activeRates.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex items-center justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                    {r.materialCode}
                  </span>
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                </div>
                <div className="mt-1 text-sm font-bold text-slate-900">{r.materialName}</div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  Effective from {formatDate(r.effectiveFrom)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-base font-extrabold text-blue-700">{formatCurrency(r.rate)}</div>
                <div className="text-[10px] text-slate-500">per {r.unit}</div>
                <button
                  type="button"
                  onClick={() => openUpdateFor(r.materialId, r.rate)}
                  className="mt-2 text-[11px] font-bold text-blue-600 hover:text-blue-800"
                >
                  Edit Rate
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Historical Rate Ledger */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
          <History className="h-4 w-4 text-slate-500" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Rate Change Ledger</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Material</th>
                <th className="py-2.5 px-4">Unit</th>
                <th className="py-2.5 px-4 text-right">Rate</th>
                <th className="py-2.5 px-4">Effective From</th>
                <th className="py-2.5 px-4">Effective To</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No rate history recorded yet.
                  </td>
                </tr>
              ) : (
                history.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      {row.materialName} ({row.materialCode})
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{row.unit}</td>
                    <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                      {formatCurrency(row.rate)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{formatDate(row.effectiveFrom)}</td>
                    <td className="py-2.5 px-4">
                      {row.effectiveTo ? (
                        <span className="text-slate-500">{formatDate(row.effectiveTo)}</span>
                      ) : (
                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                          {activeRates.some((r) => r.id === row.id) ? "CURRENT ACTIVE" : "SCHEDULED"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleUpdate}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <h2 className="text-sm font-bold text-slate-900">Update Material Selling Rate</h2>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Material</label>
              <select
                value={selectedMaterialId}
                onChange={(e) => setSelectedMaterialId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              >
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.code}) - {m.unit}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">New Selling Rate (₹)</label>
              <input
                type="number"
                min={1}
                step="0.01"
                required
                value={newRate}
                onChange={(e) => setNewRate(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Effective Date</label>
              <input
                type="date"
                required
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-lg bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isPending ? "Saving..." : "Apply Rate Update"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
