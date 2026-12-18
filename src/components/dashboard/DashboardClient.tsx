"use client";

import React, { useState } from "react";
import Link from "next/link";

import { DashboardMetrics } from "./DashboardMetrics";
import { MaterialOverview, type MaterialItemSummary } from "@/components/dashboard/MaterialOverview";
import { RecentInvoicesTable, type InvoiceRow } from "@/components/dashboard/RecentInvoicesTable";
import { VehicleDieselSummary, type DieselSummaryData } from "@/components/dashboard/VehicleDieselSummary";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { InvoicePreviewModal, type InvoicePreviewData } from "@/components/invoices/InvoicePreviewModal";
import { WhatsAppShareModal, type WhatsAppShareContext } from "@/components/modals/WhatsAppShareModal";
import { TrendingUp, Edit3, Receipt, Download } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { generateInvoicePDF } from "@/lib/pdf/invoiceGenerator";
import type { DashboardSnapshotDTO } from "@/server/actions/dashboard";

import { detailToPreview } from "@/lib/pdf/preview";

interface DashboardClientProps {
  snapshot: DashboardSnapshotDTO;
}

/**
 * Interactive Dashboard presentation wired to live PostgreSQL KPIs and snapshots.
 */
export function DashboardClient({ snapshot }: DashboardClientProps) {
  const [previewInvoice, setPreviewInvoice] = useState<InvoicePreviewData | null>(null);
  const [whatsAppContext, setWhatsAppContext] = useState<WhatsAppShareContext | null>(null);

  const materials: MaterialItemSummary[] = snapshot.materials.map((m) => ({
    id: m.id,
    name: m.name,
    code: m.code,
    unit: m.unit,
    currentRate: m.currentRate,
  }));

  const recentInvoices: InvoiceRow[] = snapshot.recentInvoices.map((inv) => ({
    id: inv.id,
    invoiceNumber: inv.invoiceNumber,
    customerName: inv.customerName,
    materialSummary: inv.materialSummary,
    quantity: inv.totalQuantity,
    unit: inv.unitSummary,
    amount: inv.total,
    date: inv.invoiceDate,
    status: inv.status,
  }));

  const dieselData: DieselSummaryData = {
    totalLitresToday: snapshot.kpis.todayDieselLitres,
    totalCostToday: snapshot.kpis.todayDieselExpense,
    recentEntries: snapshot.vehicleDieselSummary.map((v) => ({
      id: v.vehicleId,
      vehicleNumber: v.registrationNumber,
      litres: v.litres,
      cost: v.fuelExpense,
      entryType: v.vehicleType,
      time: "Fleet Total",
    })),
  };

  const latestInvoice = snapshot.featuredInvoice;
  const latestPreview = latestInvoice ? detailToPreview(latestInvoice) : null;
  const effectiveDateStr = snapshot.materials[0]?.effectiveFrom
    ? `Eff. ${formatDate(snapshot.materials[0].effectiveFrom)}`
    : "Active Rates";

  const handleOpenRatesWhatsApp = () => {
    setWhatsAppContext({
      mode: "RATES",
      businessName: snapshot.organization.name,
      defaultPhone: snapshot.organization.phone || "",
      rates: materials.map((m) => ({
        name: m.name,
        rate: m.currentRate,
        unit: m.unit,
      })),
    });
  };

  const handleOpenInvoiceWhatsApp = (inv: InvoicePreviewData) => {
    setWhatsAppContext({
      mode: "INVOICE",
      businessName: inv.businessName,
      defaultPhone: latestInvoice?.customerPhone || "",
      customerName: inv.customerName,
      invoiceNumber: inv.invoiceNumber,
      totalAmount: inv.total,
    });
  };

  return (
    <>
      <div className="space-y-6">
        <DashboardMetrics snapshot={snapshot} />
        {/* Mobile Quick Actions */}
        <div className="lg:hidden">
          <QuickActions onOpenWhatsApp={handleOpenRatesWhatsApp} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6 min-w-0">
            <MaterialOverview materials={materials} />
            <RecentInvoicesTable invoices={recentInvoices} />
            {snapshot.dieselAllowed && <VehicleDieselSummary data={dieselData} />}
          </div>

          {/* Right Column */}
          <div className="space-y-6 min-w-0">
            <div className="hidden lg:block">
              <QuickActions onOpenWhatsApp={handleOpenRatesWhatsApp} />
            </div>

            {/* E. Rate Section */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Current Rates</h3>
                </div>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {effectiveDateStr}
                </span>
              </div>

              <div className="mt-3 divide-y divide-slate-100 text-xs">
                {materials.length === 0 ? (
                  <p className="py-4 text-center text-slate-500">
                    No active materials found. Add materials to set rates.
                  </p>
                ) : (
                  materials.slice(0, 5).map((m) => (
                    <div key={m.id} className="flex items-center justify-between py-2">
                      <span className="font-medium text-slate-700 truncate pr-2">{m.name}</span>
                      <span className="font-bold text-slate-900 whitespace-nowrap">
                        {formatCurrency(m.currentRate)}/{m.unit}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2">
                <Link
                  href="/rates"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  <Edit3 className="h-3.5 w-3.5 text-blue-600" />
                  <span>Edit Rates</span>
                </Link>
                <button
                  type="button"
                  onClick={handleOpenRatesWhatsApp}
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-colors"
                >
                  Share
                </button>
              </div>
            </div>

            {/* H. Latest Invoice Preview */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-blue-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Invoice Preview</h3>
                </div>
                {latestInvoice && (
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                    {latestInvoice.status}
                  </span>
                )}
              </div>

              {latestInvoice && latestPreview ? (
                <>
                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/70 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">#{latestInvoice.invoiceNumber}</span>
                      <span className="font-extrabold text-blue-700">{formatCurrency(latestInvoice.total)}</span>
                    </div>
                    <div className="font-medium text-slate-700 truncate">{latestInvoice.customerName}</div>
                    <div className="text-[11px] text-slate-500">
                      {latestInvoice.materialSummary} • {latestInvoice.totalQuantity} {latestInvoice.unitSummary}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewInvoice(latestPreview)}
                      className="flex-1 rounded-lg bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
                    >
                      Open Full Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => generateInvoicePDF(latestPreview).save(`${latestPreview.invoiceNumber}.pdf`)}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      title="Download PDF"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="rounded-lg bg-slate-50 p-4 text-center text-xs text-slate-500">
                  No invoices issued yet.{" "}
                  <Link href="/invoices/new" className="font-semibold text-blue-600 hover:underline">
                    Create your first invoice
                  </Link>
                  .
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <InvoicePreviewModal
        isOpen={!!previewInvoice}
        onClose={() => setPreviewInvoice(null)}
        invoice={previewInvoice}
        onShareWhatsApp={() => {
          if (previewInvoice) {
            setPreviewInvoice(null);
            handleOpenInvoiceWhatsApp(previewInvoice);
          }
        }}
      />

      <WhatsAppShareModal
        isOpen={!!whatsAppContext}
        onClose={() => setWhatsAppContext(null)}
        context={whatsAppContext}
      />
    </>
  );
}
