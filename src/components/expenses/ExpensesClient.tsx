"use client";

import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import { useLedger } from "@/components/shared/useLedger";
import { PAGE_SIZE, type LedgerProps } from "@/lib/ledger";
import React, { useState } from "react";
import { Plus, Receipt } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { createExpenseAction, type ExpenseDTO } from "@/server/actions/expenses";

interface ExpensesClientProps extends LedgerProps {
  timezone?: string;
  initialExpenses: ExpenseDTO[];
}

/**
 * Operational plant & quarry overhead expenses client backed by Server Actions.
 */
export function ExpensesClient({
  page,
  total,
  filter,
  searchText,
  timezone,
  initialExpenses,
}: ExpensesClientProps) {
  const expenses = initialExpenses;
  const { setPage, refresh } = useLedger(filter, searchText);
  const [showAddModal, setShowAddModal] = useState(false);
  const [date, setDate] = useState(() => getDayBoundsInTimezone(timezone).dateLabel);
  const [category, setCategory] = useState("Crusher Spare Parts");
  const [amount, setAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE">("CASH");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    const res = await createExpenseAction({
      date,
      category,
      amount,
      paymentMethod,
      notes,
    });

    setIsPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    refresh();
    setShowAddModal(false);
    setNotes("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Plant Overhead &amp; Operational Expenses
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Record crusher jaw plates, conveyor maintenance, electricity bills, and staff welfare costs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setShowAddModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          <span>Add Expense</span>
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
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No expenses recorded yet.
                  </td>
                </tr>
              ) : (
                expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-slate-600">{formatDate(exp.date)}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-800">
                        <Receipt className="h-3 w-3 text-slate-500" />
                        {exp.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{exp.notes || "-"}</td>
                    <td className="py-3 px-4 text-slate-600">{exp.paymentMethod}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {formatCurrency(exp.amount)}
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
            onSubmit={handleAdd}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <h2 className="text-sm font-bold text-slate-900">Record Operational Expense</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="Crusher Spare Parts">Crusher Spare Parts</option>
                  <option value="Electricity & Power">Electricity &amp; Power</option>
                  <option value="Quarry Blasting / Royalty">Quarry Blasting / Royalty</option>
                  <option value="Vehicle Maintenance">Vehicle Maintenance</option>
                  <option value="Staff Welfare / Wages">Staff Welfare / Wages</option>
                  <option value="Office & Miscellaneous">Office &amp; Miscellaneous</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={amount || ""}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Mode</label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as "CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE")
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Expense Description</label>
              <textarea
                required
                minLength={2}
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Conveyor belt roller replacement"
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
                {isPending ? "Saving..." : "Save Expense"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
