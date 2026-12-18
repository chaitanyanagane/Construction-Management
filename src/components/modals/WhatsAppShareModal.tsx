"use client";

import React, { useState, useMemo } from "react";
import { X, MessageCircle, ExternalLink, AlertCircle, Phone } from "lucide-react";
import {
  sanitizeWhatsAppNumber,
  generateInvoiceWhatsAppUrl,
  generateRatesWhatsAppUrl,
  generatePaymentReminderWhatsAppUrl,
} from "@/lib/whatsapp";

export type WhatsAppShareMode = "RATES" | "INVOICE" | "REMINDER";

export interface WhatsAppShareContext {
  mode: WhatsAppShareMode;
  businessName: string;
  defaultPhone?: string;
  customerName?: string;
  invoiceNumber?: string;
  totalAmount?: number;
  outstandingBalance?: number;
  rates?: Array<{ name: string; rate: number; unit: string }>;
}

interface WhatsAppShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  context: WhatsAppShareContext | null;
}

/**
 * Interactive WhatsApp Click-to-Chat modal showing recipient validation
 * and full message preview before launching wa.me.
 */
export function WhatsAppShareModal({
  isOpen,
  onClose,
  context,
}: WhatsAppShareModalProps) {
  const [mode, setMode] = useState<WhatsAppShareMode>(context?.mode ?? "RATES");
  const [phone, setPhone] = useState(context?.defaultPhone ?? "9822011223");
  const [customerName, setCustomerName] = useState(
    context?.customerName ?? "Patil Road Infrastructure Ltd"
  );
  const [invoiceNumber, setInvoiceNumber] = useState(
    context?.invoiceNumber ?? "INV-2026-091"
  );
  const [amount, setAmount] = useState(
    context?.totalAmount ?? context?.outstandingBalance ?? 17640
  );

  React.useEffect(() => {
    if (context) {
      setMode(context.mode);
      if (context.defaultPhone) setPhone(context.defaultPhone);
      if (context.customerName) setCustomerName(context.customerName);
      if (context.invoiceNumber) setInvoiceNumber(context.invoiceNumber);
      if (context.totalAmount !== undefined) setAmount(context.totalAmount);
      else if (context.outstandingBalance !== undefined)
        setAmount(context.outstandingBalance);
    }
  }, [context]);

  const generated = useMemo(() => {
    if (!context) return null;
    if (mode === "INVOICE") {
      return generateInvoiceWhatsAppUrl({
        phone,
        customerName,
        invoiceNumber,
        totalAmount: amount,
        businessName: context.businessName,
      });
    }
    if (mode === "REMINDER") {
      return generatePaymentReminderWhatsAppUrl({
        phone,
        customerName,
        outstandingBalance: amount,
        businessName: context.businessName,
      });
    }
    return generateRatesWhatsAppUrl({
      phone,
      businessName: context.businessName,
      rates: context.rates ?? [],
    });
  }, [context, mode, phone, customerName, invoiceNumber, amount]);

  if (!isOpen || !context) return null;

  const sanitized = sanitizeWhatsAppNumber(phone);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs print:hidden">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 bg-emerald-50/70 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-emerald-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                WhatsApp Click-to-Chat Dispatch
              </h3>
              <p className="text-[11px] text-slate-500">
                Verify recipient number and preview message before opening WhatsApp
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            aria-label="Close WhatsApp modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {/* Mode Switcher */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              Message Template
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(["RATES", "INVOICE", "REMINDER"] as WhatsAppShareMode[]).map(
                (m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`rounded-lg border px-2.5 py-2 font-semibold transition-colors ${
                      mode === m
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {m === "RATES"
                      ? "Rate Card"
                      : m === "INVOICE"
                      ? "Invoice Slip"
                      : "Due Reminder"}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Recipient Phone */}
          <div>
            <label className="block font-semibold text-slate-700">
              Recipient WhatsApp Number
            </label>
            <div className="relative mt-1">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile or +91..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pl-9 text-slate-900 font-mono focus:border-emerald-500 focus:outline-hidden"
              />
              <Phone className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            </div>
            {sanitized ? (
              <p className="mt-1 text-[11px] text-emerald-700 font-medium">
                ✓ Valid WhatsApp target: +{sanitized}
              </p>
            ) : (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-rose-600 font-medium">
                <AlertCircle className="h-3 w-3 shrink-0" />
                Enter a valid 10-digit Indian mobile or international phone number
              </p>
            )}
          </div>

          {/* Context fields for Invoice / Reminder */}
          {mode !== "RATES" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700">
                  Customer Name
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-slate-900"
                />
              </div>
              {mode === "INVOICE" ? (
                <div>
                  <label className="block font-semibold text-slate-700">
                    Invoice No.
                  </label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-slate-900"
                  />
                </div>
              ) : (
                <div>
                  <label className="block font-semibold text-slate-700">
                    Balance Due (₹)
                  </label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-bold text-slate-900"
                  />
                </div>
              )}
            </div>
          )}

          {/* Message Preview */}
          <div>
            <span className="block font-semibold text-slate-700 mb-1">
              Message Preview
            </span>
            <pre className="whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-3 font-sans text-[11px] leading-relaxed text-slate-700 max-h-48 overflow-y-auto">
              {generated?.previewText ??
                "Enter a valid phone number to preview the WhatsApp message."}
            </pre>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-2 font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            {generated?.url ? (
              <a
                href={generated.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white shadow-xs transition-colors hover:bg-emerald-700"
              >
                <span>Open in WhatsApp</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg bg-slate-300 px-4 py-2 font-bold text-white"
              >
                <span>Open in WhatsApp</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
