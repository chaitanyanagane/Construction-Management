"use client";
import { CustomerPicker } from "./CustomerPicker";
import { agreedRate } from "@/lib/formatting/rates";
import { InvoiceTotals } from "./InvoiceTotals";
import React from "react";
import Link from "next/link";
import { Plus, Trash2, ArrowLeft } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useNewInvoice, type NewInvoiceClientProps } from "./useNewInvoice";
/** Render the NewInvoice workflow. */
export function NewInvoiceClient(props: NewInvoiceClientProps) {
  const {
    activeMaterials,
    customerId,
    setCustomerId,
    addCustomer,
    invoiceType,
    setInvoiceType,
    invoiceDate,
    setInvoiceDate,
    notes,
    setNotes,
    error,
    isPending,
    firstMat,
    price,
    items,
    setItems,
    previewTax,
    handleMaterialChange,
    addItem,
    removeItem,
    submitInvoice,
    customers,
    canOverride,
  } = useNewInvoice(props);
  return (
    <div className="space-y-6 tabular-nums">
      <a
        href="#invoice-total"
        className="sticky top-16 z-10 flex items-center justify-between rounded-lg bg-slate-900 px-4 py-3 text-sm text-white lg:hidden"
      >
        <strong>{formatCurrency(previewTax.grandTotal)}</strong>
        <span>Review total ↓</span>
      </a>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <Link
            aria-label="Back to invoices"
            href="/invoices"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Create Dispatch Invoice</h1>
            <p className="text-xs text-slate-500">Prices follow the selected invoice date.</p>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6 min-w-0">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {props.trip ? (
                <div className="col-span-full font-semibold">
                  {props.trip.number} · {customers.find((c) => c.id === customerId)?.name} ·{" "}
                  {props.trip.registration}
                </div>
              ) : (
                <CustomerPicker
                  customers={customers}
                  selected={customerId}
                  select={setCustomerId}
                  add={addCustomer}
                />
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Billing Mode</label>
                <select
                  aria-label="Billing mode"
                  value={invoiceType}
                  onChange={(e) => setInvoiceType(e.target.value as "TAX_INVOICE" | "NON_GST_BILL")}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                >
                  <option value="TAX_INVOICE">GST Tax Invoice</option>
                  <option value="NON_GST_BILL">Non-GST Supply Bill</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Invoice Date</label>
                <input
                  type="date"
                  aria-label="Invoice date"
                  value={invoiceDate}
                  onChange={(e) => {
                    const day = e.target.value;
                    setInvoiceDate(day);
                    setItems(items.map((i) => ({ ...i, rate: price(i.materialId, day) })));
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-bold uppercase tracking-wider text-slate-700">Aggregate Line Items</h2>
              <button
                type="button"
                onClick={addItem}
                disabled={!firstMat || !!props.trip}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Line</span>
              </button>
            </div>

            {items.length === 0 ? (
              <p className="py-6 text-center text-slate-500">
                Add active materials in catalog first to generate line items.
              </p>
            ) : (
              <div className="space-y-3">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end rounded-lg border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <div className="col-span-2 sm:col-span-4">
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Material</label>
                      <select
                        disabled={!!props.trip}
                        aria-label="Material"
                        value={item.materialId}
                        onChange={(e) => handleMaterialChange(idx, e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900"
                      >
                        {activeMaterials.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.unit})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Qty ({item.unit})</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        readOnly={!!props.trip}
                        aria-label="Quantity"
                        value={item.quantity || ""}
                        placeholder="Enter quantity"
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, quantity: Number(e.target.value) };
                          setItems(next);
                        }}
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-500 mb-1">
                        {agreedRate(props.changes, customerId, item.materialId, invoiceDate) ? "Agreed" : "Rate"}{" "}
                        (₹)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        readOnly={!canOverride || !price(item.materialId)}
                        aria-label="Unit rate"
                        value={item.rate || ""}
                        placeholder="No rate"
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, rate: Number(e.target.value) };
                          setItems(next);
                        }}
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Discount (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        aria-label="Discount"
                        value={item.discount}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, discount: Number(e.target.value) };
                          setItems(next);
                        }}
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        {formatCurrency(previewTax.items[idx]?.total ?? 0)}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          aria-label="Remove line"
                          onClick={() => removeItem(idx)}
                          className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Vehicle No. / Weighbridge Notes</label>
              <input
                type="text"
                aria-label="Vehicle or weighbridge notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tipper MH-12-RN-8899 | Weighbridge Slip #402"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>
          </div>
        </div>

        <InvoiceTotals
          previewTax={previewTax}
          isPending={isPending}
          submitInvoice={submitInvoice}
          linked={!!props.trip}
        />
      </div>
    </div>
  );
}
