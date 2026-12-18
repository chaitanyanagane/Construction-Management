"use client";

import React, { useState } from "react";
import { Plus, Search, Truck } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { changeVehicle, createVehicleAction, type VehicleDTO } from "@/server/actions/vehicles";

interface VehiclesClientProps {
  canManage: boolean;
  initialVehicles: VehicleDTO[];
}

/**
 * Plant machinery & fleet directory backed by PostgreSQL Server Actions.
 */
export function VehiclesClient({ initialVehicles, canManage }: VehiclesClientProps) {
  const [vehicles, setVehicles] = useState<VehicleDTO[]>(initialVehicles);
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [regNo, setRegNo] = useState("");
  const [vehicleType, setVehicleType] = useState("10-Wheeler Tipper");
  const [driver, setDriver] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const [editing, setEditing] = useState("");
  const [removed, setRemoved] = useState(false);
  /** Archive or restore a vehicle while keeping its fuel totals. */
  async function toggle(v: VehicleDTO) {
    if (v.isActive && !confirm("Remove this vehicle from use? History will be retained.")) return;
    setIsPending(true);
    const res = await changeVehicle(v.id, v.isActive ? "remove" : "restore");
    setIsPending(false);
    if (!res.ok) return setError(res.error);
    setVehicles((rows) => rows.map((row) => (row.id === v.id ? { ...row, ...res.data } : row)));
    setError(null);
  }
  const filtered = vehicles
    .filter((v) => v.isActive !== removed)
    .filter(
      (v) =>
        v.registrationNumber.toLowerCase().includes(search.toLowerCase()) ||
        v.vehicleType.toLowerCase().includes(search.toLowerCase()) ||
        v.ownerOrDriver.toLowerCase().includes(search.toLowerCase()),
    );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    const input = {
      registrationNumber: regNo,
      vehicleType,
      ownerOrDriver: driver,
    };
    try {
      if (editing) {
        const result = await changeVehicle(editing, input);
        if (!result.ok) return setError(result.error);
        setVehicles((rows) => rows.map((v) => (v.id === editing ? { ...v, ...result.data } : v)));
      } else {
        const result = await createVehicleAction(input);
        if (!result.ok) return setError(result.error);
        setVehicles((rows) => [result.data, ...rows]);
      }
    } finally {
      setIsPending(false);
    }
    setRemoved(false);
    setShowAddModal(false);
    setRegNo("");
    setDriver("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Vehicles &amp; Heavy Machinery Fleet
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track quarry tippers, wheel loaders, and cumulative diesel consumption per unit.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => {
              setEditing("");
              setRegNo("");
              setDriver("");
              setVehicleType("10-Wheeler Tipper");
              setError(null);
              setShowAddModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            <span>Register Vehicle</span>
          </button>
        )}
      </div>
      <label className="text-sm">
        <input type="checkbox" checked={removed} onChange={(e) => setRemoved(e.target.checked)} /> Show
        removed vehicles
      </label>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="relative">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by registration number, vehicle type, or driver..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 pl-9 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-hidden"
        />
        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
            No fleet vehicles found.
          </div>
        ) : (
          filtered.map((v) => (
            <div key={v.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Truck className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{v.registrationNumber}</div>
                    <div className="text-[11px] text-slate-500">{v.vehicleType}</div>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                  {v.isActive ? "ACTIVE" : "INACTIVE"}
                </span>
              </div>

              <div className="text-xs text-slate-600">
                Driver / Operator: <span className="font-semibold text-slate-900">{v.ownerOrDriver}</span>
              </div>

              {canManage && (
                <div className="flex gap-4 text-sm font-semibold">
                  {v.isActive && (
                    <button
                      className="text-blue-700"
                      onClick={() => {
                        setEditing(v.id);
                        setRegNo(v.registrationNumber);
                        setVehicleType(v.vehicleType);
                        setDriver(v.ownerOrDriver);
                        setError(null);
                        setShowAddModal(true);
                      }}
                    >
                      Edit
                    </button>
                  )}
                  <button disabled={isPending} className="text-rose-700" onClick={() => toggle(v)}>
                    {v.isActive ? "Delete" : "Restore"}
                  </button>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
                <div>
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">Diesel Issued</div>
                  <div className="font-bold text-slate-900">{formatNumber(v.totalFuelLitres)} L</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">Fuel Cost</div>
                  <div className="font-bold text-amber-700">{formatCurrency(v.totalFuelCost)}</div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleAdd}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <h2 className="text-sm font-bold text-slate-900">
              {editing ? "Edit vehicle" : "Register New Vehicle / Equipment"}
            </h2>
            {error && <p role="alert">{error}</p>}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Registration / Asset Number</label>
              <input
                type="text"
                required
                value={regNo}
                onChange={(e) => setRegNo(e.target.value)}
                placeholder="MH-12-RN-8899"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Vehicle / Machinery Type</label>
              <input
                type="text"
                required
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Owner / Driver Name</label>
              <input
                type="text"
                required
                value={driver}
                onChange={(e) => setDriver(e.target.value)}
                placeholder="Suresh Shinde"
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
                {isPending ? "Saving..." : "Save Vehicle"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
