import type { Metadata } from "next";
import Link from "next/link";
import { Boxes, ArrowLeft, LayoutDashboard, Receipt, FileSpreadsheet } from "lucide-react";

export const metadata: Metadata = {
  title: "404 — Page Not Found",
  description:
    "The requested page could not be found in Salunkhe Stone Crusher Management System.",
};

/**
 * Custom branded 404 Not Found page with verified operational navigation links.
 */
export default function NotFound() {
  const currentYear = new Date().getFullYear();

  return (
    <div className="flex min-h-screen flex-col justify-between overflow-x-clip bg-[#0f172a] px-4 py-10 text-slate-100">
      <div className="mx-auto my-auto w-full max-w-lg text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-500/20">
          <Boxes className="h-8 w-8" />
        </div>

        <p className="mt-6 text-xs font-bold uppercase tracking-widest text-blue-400">
          Error 404
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
          Page Not Found
        </h1>
        <p className="mt-3 text-sm text-slate-300 leading-relaxed">
          The route or dispatch record you requested does not exist or may have been moved.
          Choose one of the verified operational sections below to continue.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-xs font-bold text-white shadow-md shadow-blue-600/25 hover:bg-blue-500 transition-colors"
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/invoices"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-3 text-xs font-semibold text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <Receipt className="h-4 w-4 shrink-0 text-blue-400" />
            <span>Invoices</span>
          </Link>
          <Link
            href="/reports"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-3 text-xs font-semibold text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>Reports</span>
          </Link>
        </div>

        <div className="mt-6">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>

      <footer className="mx-auto mt-10 w-full max-w-lg border-t border-slate-800 pt-4 text-center text-[11px] text-slate-400">
        &copy; {currentYear} Salunkhe Stone Crusher ERP. All rights reserved.
      </footer>
    </div>
  );
}
