"use client";

import { CompanyLogo } from "./CompanyLogo";
import React from "react";
import { X, Printer, Download, MessageCircle } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { generateInvoicePDF } from "@/lib/pdf/invoiceGenerator";

export interface InvoicePreviewData {
  title: string;
  logo: string | null;
  businessName: string;
  businessAddress: string;
  businessGSTIN: string;
  businessPhone: string;
  invoiceNumber: string;
  invoiceDate: string;
  customerName: string;
  customerAddress?: string;
  customerGSTIN?: string;
  placeOfSupply: string;
  items: Array<{
    id: string;
    description: string;
    quantity: number;
    unit: string;
    rate: number;
    taxRate: number;
    taxableValue: number;
    taxAmount: number;
    total: number;
  }>;
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  roundOff: number;
  total: number;
  status: string;
}

interface InvoicePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: InvoicePreviewData | null;
  onDownloadPdf?: () => void;
  onPrint?: () => void;
  onShareWhatsApp?: () => void;
}

/**
 * Clean printable invoice preview modal with built-in PDF download, print isolation, and WhatsApp action.
 */
export function InvoicePreviewModal({
  isOpen,
  onClose,
  invoice,
  onDownloadPdf,
  onPrint,
  onShareWhatsApp,
}: InvoicePreviewModalProps) {
  if (!isOpen || !invoice) return null;

  const handleDownloadPdf = () => {
    if (onDownloadPdf) {
      onDownloadPdf();
      return;
    }
    const doc = generateInvoicePDF(invoice);
    doc.save(`${invoice.invoiceNumber}.pdf`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={invoice.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto print:static print:bg-white print:p-0 print:block"
    >
      <div className="relative w-full max-w-3xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8 print:my-0 print:shadow-none print:border-none print:max-w-none">
        {/* Top Action Bar (hidden during print) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3 print:hidden">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800 text-sm">
              {invoice.title} Preview ({invoice.invoiceNumber})
            </span>
            <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 uppercase">
              {invoice.status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onShareWhatsApp && (
              <button
                type="button"
                onClick={onShareWhatsApp}
                className="flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </button>
            )}
            <button
              type="button"
              onClick={onPrint || (() => window.print())}
              className="flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="flex items-center gap-1 rounded bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              aria-label="Close invoice preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Invoice Printable Sheet */}
        <div className="invoice-sheet p-6 sm:p-8 space-y-6 text-slate-800 text-xs">
          <div className="flex flex-col sm:flex-row justify-between items-start border-b border-slate-200 pb-4 gap-4">
            <div>
              <CompanyLogo src={invoice.logo} />
              <h2 className="text-lg font-black text-slate-900 uppercase">{invoice.businessName}</h2>
              <p className="text-slate-600 max-w-sm break-words mt-0.5">{invoice.businessAddress}</p>
              <p className="font-semibold text-slate-700 mt-1">
                GSTIN: <span className="font-bold text-slate-900">{invoice.businessGSTIN}</span>
              </p>
              <p className="text-slate-600">Phone: {invoice.businessPhone}</p>
            </div>
            <div className="sm:text-right">
              <span className="text-sm font-extrabold uppercase tracking-wider text-blue-600">
                {invoice.title}
              </span>
              <p className="text-base font-bold text-slate-900 mt-1">#{invoice.invoiceNumber}</p>
              <p className="text-slate-600 mt-0.5">Date: {formatDate(invoice.invoiceDate)}</p>
              <p className="text-slate-600">Place of Supply: {invoice.placeOfSupply}</p>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200/80">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Billed To</span>
            <div className="font-bold text-slate-900 text-sm mt-1">{invoice.customerName}</div>
            {invoice.customerAddress && <p className="text-slate-600 mt-0.5">{invoice.customerAddress}</p>}
            {invoice.customerGSTIN && (
              <p className="font-semibold text-slate-700 mt-1">
                Customer GSTIN: <span className="font-bold">{invoice.customerGSTIN}</span>
              </p>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                  <th className="py-2">Item Description</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Rate</th>
                  <th className="py-2 text-right">Taxable</th>
                  <th className="py-2 text-right">GST %</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 font-medium text-slate-900">{item.description}</td>
                    <td className="py-2.5 text-right font-medium text-slate-700 whitespace-nowrap">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="py-2.5 text-right text-slate-700 whitespace-nowrap">
                      {formatCurrency(item.rate)}
                    </td>
                    <td className="py-2.5 text-right text-slate-700 whitespace-nowrap">
                      {formatCurrency(item.taxableValue)}
                    </td>
                    <td className="py-2.5 text-right text-slate-700">{item.taxRate}%</td>
                    <td className="py-2.5 text-right font-bold text-slate-900 whitespace-nowrap">
                      {formatCurrency(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-2">
            <div className="w-64 space-y-1.5 text-right">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal (Taxable):</span>
                <span className="font-semibold text-slate-800">{formatCurrency(invoice.subtotal)}</span>
              </div>
              {invoice.cgst > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>CGST:</span>
                  <span className="font-semibold text-slate-800">{formatCurrency(invoice.cgst)}</span>
                </div>
              )}
              {invoice.sgst > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>SGST:</span>
                  <span className="font-semibold text-slate-800">{formatCurrency(invoice.sgst)}</span>
                </div>
              )}
              {invoice.igst > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>IGST:</span>
                  <span className="font-semibold text-slate-800">{formatCurrency(invoice.igst)}</span>
                </div>
              )}
              {invoice.roundOff !== 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Round Off:</span>
                  <span className="font-semibold text-slate-800">{formatCurrency(invoice.roundOff)}</span>
                </div>
              )}
              <div className="border-t-2 border-slate-900 pt-2 flex justify-between text-base font-black text-slate-950">
                <span>Grand Total:</span>
                <span className="text-blue-700">{formatCurrency(invoice.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
