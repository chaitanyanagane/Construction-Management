"use client";

import { ageLabels, quantitiesByUnit, csvRow } from "@/lib/formatting/reports";
import React, { useState } from "react";
import { Download, Printer } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { ReportsSnapshotDTO } from "@/server/actions/reports";

interface ReportsClientProps {
  snapshot: ReportsSnapshotDTO;
}

/**
 * Interactive sales-by-material & customer aging analytics report with CSV/Print export.
 */
export function ReportsClient({ snapshot }: ReportsClientProps) {
  const [activeTab, setActiveTab] = useState<"SALES" | "CUSTOMERS">("SALES");

  const { salesByMaterial, customerDues, totalExpense } = snapshot;

  const totalRevenue = salesByMaterial.reduce((s, m) => s + m.taxableRevenue, 0);
  const totalQty = quantitiesByUnit(salesByMaterial);
  const totalTax = salesByMaterial.reduce((s, m) => s + m.gstAmount, 0);
  const totalOutstanding = customerDues.reduce((s, c) => s + c.due, 0);

  const exportCSV = () => {
    const sales = activeTab === "SALES";
    const rows = sales
      ? [
          ["Material", "Quantity", "Unit", "TaxableRevenue(INR)", "GST(INR)", "GrossTotal(INR)"],
          ...salesByMaterial.map((m) => [
            m.material,
            m.quantity,
            m.unit,
            m.taxableRevenue,
            m.gstAmount,
            (m.taxableRevenue + m.gstAmount).toFixed(2),
          ]),
        ]
      : [
          ["Customer", "Phone", "TotalInvoiced(INR)", "Collected(INR)", "OutstandingDue(INR)", ...ageLabels],
          ...customerDues.map((c) => [c.customer, c.phone, c.totalBilled, c.collected, c.due, ...c.aging]),
        ];
    const csv = "\uFEFF" + rows.map(csvRow).join("");
    const filename = (sales ? "sales_" : "aging_") + snapshot.periodLabel + ".csv";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <p className="text-sm font-medium">
        Period · {snapshot.periodLabel} · Balances for these invoices as of {snapshot.asOf}
      </p>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5 print:hidden">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Business Intelligence &amp; GST Reports
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live product dispatch performance, GST liability, expenses, and customer aging.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Taxable Revenue</div>
          <div className="mt-1 text-xl font-extrabold text-blue-700">{formatCurrency(totalRevenue)}</div>
          <div className="text-xs text-slate-500">
            {totalQty.map(([unit, qty]) => formatNumber(qty) + " " + unit).join(" · ") || "No dispatches"}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Total GST Collected</div>
          <div className="mt-1 text-xl font-extrabold text-emerald-700">{formatCurrency(totalTax)}</div>
          <div className="text-xs text-slate-500">CGST + SGST + IGST</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Receivables Due</div>
          <div className="mt-1 text-xl font-extrabold text-rose-600">{formatCurrency(totalOutstanding)}</div>
          <div className="text-xs text-slate-500">
            Across {customerDues.filter((c) => c.due > 0).length} accounts
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Overhead Expenses</div>
          <div className="mt-1 text-xl font-extrabold text-amber-700">{formatCurrency(totalExpense)}</div>
          <div className="text-xs text-slate-500">Plant &amp; quarry overheads</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 print:hidden">
        <button
          type="button"
          onClick={() => setActiveTab("SALES")}
          className={`rounded-lg px-4 py-2 text-xs font-bold ${
            activeTab === "SALES"
              ? "bg-blue-600 text-white"
              : "bg-white border border-slate-200 text-slate-700"
          }`}
        >
          Sales by Material
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("CUSTOMERS")}
          className={`rounded-lg px-4 py-2 text-xs font-bold ${
            activeTab === "CUSTOMERS"
              ? "bg-blue-600 text-white"
              : "bg-white border border-slate-200 text-slate-700"
          }`}
        >
          Days since invoice · {snapshot.asOf}
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          {activeTab === "SALES" ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Aggregate Material</th>
                  <th className="py-3 px-4 text-right">Dispatched Qty</th>
                  <th className="py-3 px-4 text-right">Taxable Value</th>
                  <th className="py-3 px-4 text-right">GST Amount</th>
                  <th className="py-3 px-4 text-right">Gross Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {salesByMaterial.length === 0 ? (
                  <tr>
                    <td colSpan={5 + ageLabels.length} className="py-10 text-center text-slate-500">
                      No issued invoice sales data available yet.
                    </td>
                  </tr>
                ) : (
                  salesByMaterial.map((m, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">{m.material}</td>
                      <td className="py-3 px-4 text-right text-slate-700">
                        {formatNumber(m.quantity)} {m.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold">
                        {formatCurrency(m.taxableRevenue)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600">{formatCurrency(m.gstAmount)}</td>
                      <td className="py-3 px-4 text-right font-bold text-blue-700">
                        {formatCurrency(m.taxableRevenue + m.gstAmount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4 text-right">Total Billed</th>
                  <th className="py-3 px-4 text-right">Collected</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  {ageLabels.map((label) => (
                    <th className="px-3 text-right whitespace-nowrap" key={label}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {customerDues.length === 0 ? (
                  <tr>
                    <td colSpan={5 + ageLabels.length} className="py-10 text-center text-slate-500">
                      No customer billing activity recorded yet.
                    </td>
                  </tr>
                ) : (
                  customerDues.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">{c.customer}</td>
                      <td className="py-3 px-4 text-slate-600">{c.phone}</td>
                      <td className="py-3 px-4 text-right font-semibold">{formatCurrency(c.totalBilled)}</td>
                      <td className="py-3 px-4 text-right text-emerald-700 font-semibold">
                        {formatCurrency(c.collected)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-rose-600">
                        {formatCurrency(c.due)}
                      </td>
                      {c.aging.map((amount, i) => (
                        <td className="px-3 text-right" key={ageLabels[i]}>
                          {formatCurrency(amount)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
