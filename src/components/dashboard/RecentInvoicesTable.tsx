import React from "react";
import Link from "next/link";
import { Receipt, Eye, ArrowRight } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

export interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  customerName: string;
  materialSummary: string;
  quantity: number;
  unit: string;
  amount: number;
  date: string;
  status: "ISSUED" | "PAID" | "PARTIAL" | "DRAFT" | "CANCELLED";
}

interface RecentInvoicesTableProps {
  invoices: InvoiceRow[];
}

const statusBadgeStyles: Record<string, string> = {
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PARTIAL: "bg-amber-50 text-amber-700 border-amber-200",
  ISSUED: "bg-blue-50 text-blue-700 border-blue-200",
  DRAFT: "bg-slate-100 text-slate-700 border-slate-300",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
};

/**
 * Recent Invoices component with desktop non-clipping table layout and mobile stacked cards.
 */
export function RecentInvoicesTable({ invoices }: RecentInvoicesTableProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-blue-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Recent Invoices &amp; Dispatch
          </h3>
        </div>
        <Link
          href="/invoices"
          className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
        >
          <span>All Invoices</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Mobile Card List (avoids horizontal table clipping on phones) */}
      <div className="mt-4 space-y-3 md:hidden">
        {invoices.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            No invoices issued today.
          </p>
        ) : (
          invoices.map((inv) => (
            <div
              key={inv.id}
              className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-3 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">
                    {inv.invoiceNumber}
                  </span>
                  <span className="ml-2 text-[10px] text-slate-400">
                    {formatDate(inv.date)}
                  </span>
                </div>
                <span
                  className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                    statusBadgeStyles[inv.status] || "bg-slate-100 text-slate-700"
                  }`}
                >
                  {inv.status}
                </span>
              </div>
              <div className="font-semibold text-slate-800">
                {inv.customerName}
              </div>
              <div className="flex items-center justify-between text-slate-600 pt-1 border-t border-slate-200/60">
                <span>
                  {inv.materialSummary} • {inv.quantity} {inv.unit}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">
                    {formatCurrency(inv.amount)}
                  </span>
                  <Link
                    href={`/invoices/${inv.id}`}
                    className="rounded bg-white border border-slate-200 p-1 text-blue-600 hover:bg-blue-50"
                    title="View Invoice"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table (compact column widths so all 7 columns fit without clipping) */}
      <div className="mt-4 hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <th className="py-2.5 px-2">Invoice #</th>
              <th className="py-2.5 px-2">Customer</th>
              <th className="py-2.5 px-2">Material</th>
              <th className="py-2.5 px-2 text-right">Qty</th>
              <th className="py-2.5 px-2 text-right">Amount</th>
              <th className="py-2.5 px-2 text-center">Status</th>
              <th className="py-2.5 px-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 text-center text-slate-400">
                  No invoices issued today.
                </td>
              </tr>
            ) : (
              invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-2 font-semibold text-slate-900 whitespace-nowrap">
                    {inv.invoiceNumber}
                    <div className="text-[10px] text-slate-400 font-normal">
                      {formatDate(inv.date)}
                    </div>
                  </td>
                  <td className="py-3 px-2 font-medium text-slate-800 max-w-[160px] truncate" title={inv.customerName}>
                    {inv.customerName}
                  </td>
                  <td className="py-3 px-2 text-slate-600 max-w-[140px] truncate" title={inv.materialSummary}>
                    {inv.materialSummary}
                  </td>
                  <td className="py-3 px-2 text-right font-medium text-slate-700 whitespace-nowrap">
                    {inv.quantity} {inv.unit}
                  </td>
                  <td className="py-3 px-2 text-right font-bold text-slate-900 whitespace-nowrap">
                    {formatCurrency(inv.amount)}
                  </td>
                  <td className="py-3 px-2 text-center whitespace-nowrap">
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        statusBadgeStyles[inv.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right whitespace-nowrap">
                    <Link
                      href={`/invoices/${inv.id}`}
                      className="inline-flex items-center gap-1 rounded bg-slate-100 p-1.5 text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                      title="View Invoice"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
