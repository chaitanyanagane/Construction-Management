"use client";
import Link from "next/link";
import { useState } from "react";
import type { customerLedger } from "@/lib/customerLedger";
import { formatCurrency, formatDate } from "@/lib/utils";
import { csvRow } from "@/lib/formatting/reports";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { PAGE_SIZE } from "@/lib/ledger";

/** Show newest entries first while retaining chronological balances for the full statement. */
export function Statement({ account, name }: { account: ReturnType<typeof customerLedger>; name: string }) {
  const [page, setPage] = useState(1);
  const { entries, billed, received, balance } = account;
  const end = entries.length - (page - 1) * PAGE_SIZE;
  const visible = entries.slice(Math.max(0, end - PAGE_SIZE), end).reverse();
  function download() {
    const csv = [
      ["Customer", "Date", "Invoice", "Type", "Details", "Debit", "Credit", "Balance"],
      ...entries.map((e) => [name, formatDate(e.date), e.number, e.type, e.detail, e.debit, e.credit, e.balance]),
    ]
      .map(csvRow)
      .join("");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    link.download = name + "-ledger.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }
  return (
    <section className="space-y-5 tabular-nums">
      <dl className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
        {Object.entries({ "Total billed": billed, "Net receipts": received, "Balance due": balance }).map(
          ([label, value]) => (
            <div key={label} className="flex justify-between gap-2 sm:block">
              <dt className="text-sm text-slate-600">{label}</dt>
              <dd className="font-bold sm:text-xl">{formatCurrency(value)}</dd>
            </div>
          ),
        )}
      </dl>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div>
            <h2 className="font-semibold">Account activity</h2>
            <p className="text-xs text-slate-600">All posted invoices and receipts · Latest first</p>
          </div>
          <button
            disabled={!entries.length}
            onClick={download}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
          >
            Export full CSV
          </button>
        </div>
        {!entries.length && <p className="p-6 text-sm text-slate-600">No posted transactions yet.</p>}
        {visible.map((e, i) => (
          <div
            key={end - i}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] break-words items-center gap-2 border-t border-slate-200 p-4 text-sm md:grid-cols-[1fr_1fr_1fr_1fr]"
          >
            <div className="min-w-0">
              <strong>{e.type}</strong>
              <div className="text-xs text-slate-500">{formatDate(e.date)}</div>
            </div>
            <Link
              className="text-right md:text-left break-all text-blue-700 hover:underline"
              href={"/invoices/" + e.invoiceId}
            >
              {e.number}
            </Link>
            <div className={e.credit ? "text-emerald-700 md:text-right" : "md:text-right"}>
              {e.credit ? "−" : "+"}
              {formatCurrency(e.credit || e.debit)}
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500">Balance </span>
              <strong>{formatCurrency(e.balance)}</strong>
            </div>
            {e.detail && <p className="col-span-full break-words text-xs text-slate-600">{e.detail}</p>}
          </div>
        ))}
        <PaginationControls page={page} pageSize={PAGE_SIZE} totalItems={entries.length} onPageChange={setPage} />
      </div>
    </section>
  );
}
