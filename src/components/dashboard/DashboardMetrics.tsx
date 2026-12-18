"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { formatCurrency, formatNumber, formatDate } from "@/lib/utils";
import type { DashboardSnapshotDTO } from "@/server/actions/dashboard";

/** Show a daily summary and a selectable comparison of invoices and unreversed receipts. */
export function DashboardMetrics({ snapshot }: { snapshot: DashboardSnapshotDTO }) {
  const [period, setPeriod] = useState(7);
  const { activity, kpis, dieselAllowed, dues } = snapshot;
  const days = activity.days.slice(-period);
  const max = Math.max(1, ...days.flatMap((d) => [d.sales, d.receipts]));
  const today = days[days.length - 1];
  const [selection, setSelection] = useState("");
  const selected = days.find((d) => d.date === selection) ?? today;
  const metrics = [
    [
      "Sales",
      formatCurrency(today.sales),
      "/invoices",
      today.count === 1 ? "1 invoice" : today.count + " invoices",
    ],
    ["Collections", formatCurrency(today.receipts), "/payments", "Active receipts"],
    ["Overheads", formatCurrency(activity.expenses), "/expenses", "Excludes diesel"],
    ["Outstanding", formatCurrency(kpis.outstandingBalance), "/customers", "All open balances"],
    ...(dieselAllowed
      ? [
          [
            "Diesel issued",
            formatNumber(kpis.todayDieselLitres) + " L",
            "/reports/daily-diesel",
            formatCurrency(kpis.todayDieselExpense),
          ],
          [
            "Tank stock",
            formatNumber(activity.stock) + " L",
            "/diesel",
            activity.stock < 0 ? "Check missing purchases" : "Estimated closing",
          ],
        ]
      : []),
  ];
  return (
    <section className="space-y-5 tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600">{formatDate(today.date)}</p>
          <h1 className="text-xl font-bold tracking-tight sm:text-3xl">Today’s operations</h1>
        </div>
        <Link
          href="/invoices/new"
          className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 active:scale-95"
        >
          <Plus size={17} />
          New invoice
        </Link>
      </div>
      <div
        className={
          "grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 " +
          (dieselAllowed ? "md:grid-cols-3 xl:grid-cols-6" : "md:grid-cols-4")
        }
      >
        {metrics.map(([label, value, href, hint]) => (
          <Link href={href} key={label} className="group min-w-0 bg-white p-4 transition hover:bg-blue-50">
            <span className="flex items-center justify-between text-sm font-medium text-slate-600">
              {label}
              <ArrowUpRight size={14} className="text-slate-400 group-hover:text-blue-700" />
            </span>
            <strong className="my-1 block break-words text-lg tracking-tight text-slate-950 sm:text-xl">
              {value}
            </strong>
            <span
              className={
                label === "Tank stock" && activity.stock < 0 ? "text-xs text-amber-800" : "text-xs text-slate-500"
              }
            >
              {hint}
            </span>
          </Link>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-xl bg-slate-900 p-4 text-white sm:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Sales and collections</h2>
            <div className="flex gap-1 rounded-lg bg-slate-800 p-1">
              {[7, 30].map((n) => (
                <button
                  key={n}
                  aria-pressed={period === n}
                  onClick={() => {
                    setPeriod(n);
                    setSelection("");
                  }}
                  className="rounded-md px-3 py-2 text-xs font-semibold aria-pressed:bg-white aria-pressed:text-slate-900"
                >
                  {n} days
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <span className="text-slate-300">{formatDate(selected.date)}</span>
            <span className="text-blue-300">Sales {formatCurrency(selected.sales)}</span>
            <span className="text-teal-300">Collected {formatCurrency(selected.receipts)}</span>
          </div>
          <div className="mt-4 flex h-36 border-y border-slate-600 bg-[linear-gradient(to_bottom,transparent_96%,#334155_96%)] bg-[size:100%_25%]">
            {days.map((d) => (
              <button
                key={d.date}
                aria-label={formatDate(d.date) + " sales " + d.sales + " collected " + d.receipts}
                onFocus={() => setSelection(d.date)}
                onClick={() => setSelection(d.date)}
                onMouseEnter={() => setSelection(d.date)}
                aria-pressed={d === selected}
                className="flex min-w-0 flex-1 items-end justify-center gap-px aria-pressed:bg-white/10"
              >
                <span
                  className="w-1/3 max-w-5 rounded-t-sm bg-blue-400"
                  style={{ height: (d.sales / max) * 100 + "%" }}
                />
                <span
                  className="w-1/3 max-w-5 rounded-t-sm bg-teal-300"
                  style={{ height: (d.receipts / max) * 100 + "%" }}
                />
              </button>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-slate-300">
            <span>{formatDate(days[0].date)}</span>
            <span>Today</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">Largest customer balances</h2>
          <p className="mb-3 text-xs text-slate-500">All open invoices · Select a ledger</p>
          {!dues.length && <p className="py-8 text-sm text-slate-600">No balances outstanding.</p>}
          {dues.map((d) => (
            <Link
              key={d.id}
              href={"/customers/" + d.id}
              className="flex flex-wrap justify-between gap-1 border-t border-slate-100 py-3 text-sm hover:text-blue-700"
            >
              <span className="truncate">{d.name}</span>
              <strong>{formatCurrency(d.amount)}</strong>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
