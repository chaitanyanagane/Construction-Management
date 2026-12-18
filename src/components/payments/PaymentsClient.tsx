"use client";
import React from "react";
import { Plus, RotateCcw } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { usePayments, type PaymentsClientProps } from "./usePayments";
/** Render the Payments workflow. */
export function PaymentsClient(props: PaymentsClientProps) {
  const {
    payments,
    invoices,
    setPage,
    showAddModal,
    setShowAddModal,
    selectedInvoiceId,
    amount,
    setAmount,
    method,
    setMethod,
    refNo,
    setRefNo,
    reverseTarget,
    setReverseTarget,
    reversalReason,
    setReversalReason,
    error,
    setError,
    isPending,
    handleInvoiceChange,
    handleRecord,
    handleReverse,
    page,
    total,
    PAGE_SIZE,
  } = usePayments(props);
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Customer Receipts &amp; Payment Ledger
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Record UPI, cash, and bank payments or issue audited ledger reversals without deleting history.
          </p>
        </div>

        <button
          type="button"
          disabled={invoices.length === 0}
          onClick={() => {
            setError(null);
            handleInvoiceChange(invoices[0]?.id ?? "");
            setShowAddModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Record Payment</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Invoice No.</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Method &amp; Ref</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No payments recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className={p.isReversed ? "bg-rose-50/40" : "hover:bg-slate-50"}>
                    <td className="py-3 px-4 font-bold text-slate-900">{p.invoiceNumber}</td>
                    <td className="py-3 px-4 text-slate-700">{p.customerName}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {p.method}
                      {p.referenceNumber ? ` • ${p.referenceNumber}` : ""}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{formatDate(p.paidAt)}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">{formatCurrency(p.amount)}</td>
                    <td className="py-3 px-4 text-center">
                      {p.isReversed ? (
                        <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          REVERSED
                        </span>
                      ) : (
                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                          SETTLED
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {!p.isReversed && (
                        <button
                          type="button"
                          onClick={() => {
                            setReverseTarget(p);
                            setError(null);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-800"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reverse</span>
                        </button>
                      )}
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
            <h2 className="text-sm font-bold text-slate-900">Record Invoice Payment</h2>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Outstanding Invoice</label>
              <select
                value={selectedInvoiceId}
                onChange={(e) => handleInvoiceChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                {invoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — {inv.customerName} (Due {formatCurrency(inv.balanceDue)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Amount Received (₹)</label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Payment Mode</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as "CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="UPI">UPI</option>
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
                <option value="CHEQUE">Cheque</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reference Number (Optional)</label>
              <input
                type="text"
                value={refNo}
                onChange={(e) => setRefNo(e.target.value)}
                placeholder="UPI / NEFT Ref"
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
                {isPending ? "Recording..." : "Save Payment"}
              </button>
            </div>
          </form>
        </div>
      )}

      {reverseTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleReverse}
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <h2 className="text-sm font-bold text-rose-700">
              Reverse Payment ({formatCurrency(reverseTarget.amount)})
            </h2>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Audit Reason (min 5 chars)</label>
              <textarea
                required
                minLength={5}
                rows={3}
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
                placeholder="Cheque dishonoured / duplicate UPI entry"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReverseTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-lg bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {isPending ? "Reversing..." : "Confirm Reversal"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
