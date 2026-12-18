"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Printer, MessageCircle, IndianRupee, Ban } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { generateInvoicePDF } from "@/lib/pdf/invoiceGenerator";
import { WhatsAppShareModal, type WhatsAppShareContext } from "@/components/modals/WhatsAppShareModal";
import { cancelInvoiceAction, type InvoiceDetailDTO } from "@/server/actions/invoices";
import { recordPaymentAction } from "@/server/actions/payments";
import { InvoiceHeading, InvoiceSheet } from "./InvoiceSheet";

import { detailToPreview } from "@/lib/pdf/preview";

interface InvoiceDetailClientProps {
  initialInvoice: InvoiceDetailDTO | null;
}

/**
 * Interactive immutable invoice detail view supporting PDF download,
 * print, WhatsApp sharing, payment allocation, and audited cancellation.
 */
export function InvoiceDetailClient({ initialInvoice }: InvoiceDetailClientProps) {
  const [invoice, setInvoice] = useState<InvoiceDetailDTO | null>(initialInvoice);
  const [payAmount, setPayAmount] = useState(initialInvoice?.balanceDue || 0);
  const [payMethod, setPayMethod] = useState<"CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE">("UPI");
  const [payRef, setPayRef] = useState("");
  const [showPayModal, setShowPayModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [whatsAppContext, setWhatsAppContext] = useState<WhatsAppShareContext | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  if (!invoice) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-600">
        Invoice could not be found or database is disconnected.{" "}
        <Link href="/invoices" className="font-bold text-blue-600 hover:underline">
          Return to Invoices
        </Link>
      </div>
    );
  }

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    const res = await recordPaymentAction({
      invoiceId: invoice.id,
      amount: payAmount,
      method: payMethod,
      referenceNumber: payRef || undefined,
      idempotencyKey: `pay-${invoice.id}-${Date.now()}`,
    });

    setIsPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    setInvoice({
      ...invoice,
      paidAmount: res.data.paidAmount,
      balanceDue: res.data.balanceDue,
      status: res.data.invoiceStatus,
      payments: [
        {
          id: res.data.paymentId,
          amount: payAmount,
          method: payMethod,
          referenceNumber: payRef || null,
          paidAt: new Date().toISOString(),
          isReversed: false,
          reversalReason: null,
        },
        ...invoice.payments,
      ],
    });
    setPayAmount(res.data.balanceDue);
    setPayRef("");
    setShowPayModal(false);
  };

  const handleCancelInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    const res = await cancelInvoiceAction(invoice.id, cancelReason);
    setIsPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    setInvoice({
      ...invoice,
      status: "CANCELLED",
      balanceDue: 0,
    });
    setShowCancelModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/invoices"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <InvoiceHeading invoice={invoice} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => generateInvoicePDF(detailToPreview(invoice)).save(`${invoice.invoiceNumber}.pdf`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setWhatsAppContext({
                mode: "INVOICE",
                businessName: invoice.organization.name,
                defaultPhone: invoice.customerPhone,
                customerName: invoice.customerName,
                invoiceNumber: invoice.invoiceNumber,
                totalAmount: invoice.total,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </button>
          {invoice.status !== "CANCELLED" && invoice.status !== "PAID" && invoice.balanceDue > 0 && (
            <button
              type="button"
              onClick={() => {
                setPayAmount(invoice.balanceDue);
                setShowPayModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              <IndianRupee className="h-3.5 w-3.5" />
              <span>Record Payment</span>
            </button>
          )}
          {invoice.status !== "CANCELLED" && invoice.paidAmount === 0 && (
            <button
              type="button"
              onClick={() => setShowCancelModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Ban className="h-3.5 w-3.5" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <InvoiceSheet invoice={invoice} />
      {/* Modals */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleRecordPayment}
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <h2 className="text-sm font-bold text-slate-900">Record Payment for #{invoice.invoiceNumber}</h2>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Amount (₹) — Due: {formatCurrency(invoice.balanceDue)}
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                max={invoice.balanceDue}
                required
                value={payAmount}
                onChange={(e) => setPayAmount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as "CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="UPI">UPI</option>
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
                <option value="CHEQUE">Cheque</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reference / UTR No. (Optional)</label>
              <input
                type="text"
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="UTR / UPI Ref"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPayModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-lg bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isPending ? "Saving..." : "Confirm Payment"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCancelInvoice}
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <h2 className="text-sm font-bold text-rose-700">Cancel Invoice #{invoice.invoiceNumber}</h2>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Audit Reason for Cancellation</label>
              <textarea
                required
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Duplicate dispatch entry / customer order cancelled"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-lg bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {isPending ? "Cancelling..." : "Cancel Invoice"}
              </button>
            </div>
          </form>
        </div>
      )}

      <WhatsAppShareModal
        isOpen={!!whatsAppContext}
        onClose={() => setWhatsAppContext(null)}
        context={whatsAppContext}
      />
    </div>
  );
}
