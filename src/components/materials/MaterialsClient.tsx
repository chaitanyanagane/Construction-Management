"use client";
import { CatalogImport } from "./CatalogImport";
import React from "react";
import { Plus, Search, Pencil } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { useMaterials, type MaterialsClientProps } from "./useMaterials";
/** Render the Materials workflow. */
export function MaterialsClient(props: MaterialsClientProps) {
  const {
    materials,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    page,
    setPage,
    showModal,
    setShowModal,
    editingId,
    name,
    setName,
    code,
    setCode,
    unit,
    setUnit,
    rate,
    setRate,
    taxRate,
    setTaxRate,
    error,
    isPending,
    filtered,
    paged,
    openAdd,
    openEdit,
    handleSave,
    toggleStatus,
    PAGE_SIZE,
  } = useMaterials(props);
  return (
    <div className="space-y-6">
      {props.owner && <CatalogImport />}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Crusher Materials &amp; Aggregates
            </h1>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-blue-800">
              {materials.length} Products
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage manufactured aggregate sizes, default units, and active price points.
          </p>
        </div>

        {props.canManage && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Material Product</span>
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search material by name or product code..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 pl-9 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-hidden"
          />
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
        </div>
        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-300 bg-white p-1">
          {(["ALL", "ACTIVE", "DISABLED"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter(status);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                statusFilter === status ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Material Name</th>
                <th className="py-3 px-4">Unit</th>
                <th className="py-3 px-4 text-right">Current Rate</th>
                <th className="py-3 px-4 text-right">GST %</th>
                <th className="py-3 px-4 text-center">Status</th>
                {props.canManage && <th className="py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No materials matched your filter.
                  </td>
                </tr>
              ) : (
                paged.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{m.code}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{m.name}</td>
                    <td className="py-3 px-4 text-slate-600">{m.unit}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {m.currentRate ? formatCurrency(m.currentRate) : "Unpriced"}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600">{m.defaultTaxRate}%</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          m.isActive
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-600 border border-slate-300"
                        }`}
                      >
                        {m.isActive ? "ACTIVE" : "DISABLED"}
                      </span>
                    </td>
                    {props.canManage && (
                      <td className="py-3 px-4 text-right space-x-3">
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-blue-700"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              !m.isActive ||
                              confirm(
                                "Remove from active materials? History is retained. Restore from Disabled.",
                              )
                            )
                              void toggleStatus(m.id);
                          }}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                        >
                          {m.isActive ? (props.owner ? "Delete" : "Deactivate") : "Enable"}
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <PaginationControls
          page={page}
          pageSize={PAGE_SIZE}
          totalItems={filtered.length}
          onPageChange={setPage}
        />
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h2 className="text-sm font-bold text-slate-900">
              {editingId ? "Edit Material Product" : "Add New Aggregate Material"}
            </h2>

            {error && (
              <p role="alert" className="text-sm text-rose-700">
                {error}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Material Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="20 mm Metal Basalt"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Code</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="20MM"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase text-slate-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                >
                  <option value="Brass">Brass</option>
                  <option value="MT">MT</option>
                  <option value="Cubic Meter">Cubic Meter</option>
                  <option value="Tractor">Tractor</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {editingId ? "Selling" : "Initial"} Rate (₹)
                </label>
                <input
                  type="number"
                  required={!editingId || !!materials.find((m) => m.id === editingId)?.currentRate}
                  min={0.01}
                  step="0.01"
                  value={rate || ""}
                  onChange={(e) => setRate(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Default GST %</label>
                <input
                  type="number"
                  required
                  min={0}
                  max={28}
                  value={taxRate}
                  onChange={(e) => setTaxRate(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isPending ? "Saving..." : editingId ? "Save Changes" : "Save Material"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
