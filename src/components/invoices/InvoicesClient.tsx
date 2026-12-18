"use client";

import { useLedger } from "@/components/shared/useLedger";
import { PAGE_SIZE, type LedgerProps } from "@/lib/ledger";
import React, { useState } from "react";
import Link from "next/link";
import { Plus, Search, Eye, Download } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getInvoiceDetailAction, type InvoiceListItemDTO } from "@/server/actions/invoices";
import { InvoicePreviewModal, type InvoicePreviewData } from "@/components/invoices/InvoicePreviewModal";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { generateInvoicePDF } from "@/lib/pdf/invoiceGenerator";

import { detailToPreview } from "@/lib/pdf/preview";

interface InvoicesClientProps extends LedgerProps {
  initialInvoices: InvoiceListItemDTO[];
}

/**
 * Dispatch billing ledger list with search, status filtering, pagination, and PDF preview.
 */
export function InvoicesClient({ page, total, filter, searchText, initialInvoices }: InvoicesClientProps) {
  const [search, setSearch] = useState(searchText ?? "");
  const statusFilter = filter ?? "ALL";
  const { setPage } = useLedger(filter, searchText);
  React.useEffect(() => {
    if (search === (searchText ?? "")) return;
    const timer = setTimeout(() => setPage(1, statusFilter, search), 350);
    return () => clearTimeout(timer);
  }, [search, searchText, setPage, statusFilter]);
  const [previewInvoice, setPreviewInvoice] = useState<InvoicePreviewData | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const paged = initialInvoices;

  const handleOpenPreview = async (id: string, downloadOnly = false) => {
    setLoadingId(id);
    const res = await getInvoiceDetailAction(id);
    setLoadingId(null);
    if (!res.ok) return;
    const preview = detailToPreview(res.data);
    if (downloadOnly) {
      generateInvoicePDF(preview).save(`${preview.invoiceNumber}.pdf`);
    } else {
      setPreviewInvoice(preview);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Tax Invoices &amp; Dispatch Billing
            </h1>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-blue-800">
              {total} Invoices
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Review issued bills, track payment balances, and export official GST PDFs.
          </p>
        </div>

        <Link
          href="/invoices/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Generate New Invoice</span>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
            placeholder="Search by invoice number or contractor name..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 pl-9 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-hidden"
          />
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1, e.target.value);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="ALL">All Statuses</option>
          <option value="ISSUED">Issued</option>
          <option value="PARTIAL">Partial</option>
          <option value="PAID">Paid</option>
          <option value="DRAFT">Draft</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Invoice No.</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Materials</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No invoices matched your filters.
                  </td>
                </tr>
              ) : (
                paged.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-blue-700">
                      <Link href={`/invoices/${inv.id}`} className="hover:underline">
                        {inv.invoiceNumber}
                      </Link>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{inv.customerName}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                      {inv.materialSummary} ({inv.totalQuantity} {inv.unitSummary})
                    </td>
                    <td className="py-3 px-4 text-slate-600">{formatDate(inv.invoiceDate)}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {formatCurrency(inv.total)}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-rose-600">
                      {formatCurrency(inv.balanceDue)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 border border-slate-200">
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        disabled={loadingId === inv.id}
                        onClick={() => handleOpenPreview(inv.id, false)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3 w-3" />
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        disabled={loadingId === inv.id}
                        onClick={() => handleOpenPreview(inv.id, true)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Download className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <PaginationControls page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={setPage} />
      </div>

      <InvoicePreviewModal
        isOpen={!!previewInvoice}
        onClose={() => setPreviewInvoice(null)}
        invoice={previewInvoice}
      />
    </div>
  );
}
