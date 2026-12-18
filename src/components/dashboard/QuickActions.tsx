"use client";

import React from "react";
import Link from "next/link";
import { PlusCircle, UserPlus, TrendingUp, BarChart3, MessageCircle } from "lucide-react";

interface QuickActionsProps {
  onOpenWhatsApp?: () => void;
}

/**
 * Right-side quick action panel on desktop, converting to compact 2-column grid on mobile.
 */
export function QuickActions({ onOpenWhatsApp }: QuickActionsProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Quick Actions
        </h3>
        <span className="text-[11px] font-medium text-slate-400">Shortcuts</span>
      </div>

      <div className="mt-4 grid grid-cols-2 lg:grid-cols-1 gap-2.5">
        <Link
          href="/invoices/new"
          className="col-span-2 lg:col-span-1 flex items-center gap-2.5 rounded-lg bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition-colors"
        >
          <PlusCircle className="h-4 w-4 shrink-0" />
          <span>New Invoice (Billing)</span>
        </Link>

        <Link
          href="/customers?new=1"
          className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <UserPlus className="h-4 w-4 text-slate-500 shrink-0" />
          <span className="truncate">Add Customer</span>
        </Link>

        <Link
          href="/rates"
          className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <TrendingUp className="h-4 w-4 text-slate-500 shrink-0" />
          <span className="truncate">Update Rates</span>
        </Link>

        <Link
          href="/reports"
          className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <BarChart3 className="h-4 w-4 text-slate-500 shrink-0" />
          <span className="truncate">Sales Report</span>
        </Link>

        <button
          type="button"
          onClick={onOpenWhatsApp}
          className="flex items-center gap-2.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors text-left"
        >
          <MessageCircle className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="truncate">WhatsApp Share</span>
        </button>
      </div>
    </div>
  );
}
