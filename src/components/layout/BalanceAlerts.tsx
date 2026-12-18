"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getBalanceAlerts, type BalanceAlert } from "@/server/actions/alerts";
import { formatCurrency } from "@/lib/utils";

/** Display fresh invoice balances without treating an unavailable result as zero. */
export function BalanceAlerts({ close }: { close: () => void }) {
  const [rows, setRows] = useState<BalanceAlert[]>([]);
  const [message, setMessage] = useState("Loading balances…");
  useEffect(() => {
    let active = true;
    getBalanceAlerts()
      .then((result) => {
        if (!active) return;
        if (!result.ok) return setMessage("Balances unavailable");
        setRows(result.data);
        setMessage(result.data.length ? "" : "No outstanding invoices");
      })
      .catch(() => {
        if (active) setMessage("Balances unavailable");
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <section className="absolute -right-12 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white shadow-xl z-50 p-3 text-sm">
      <h2 className="font-bold">Largest open balances</h2>
      <p role="status">{message}</p>
      {rows.map((row) => (
        <Link
          key={row.id}
          href={"/invoices/" + row.id}
          onClick={close}
          className="flex justify-between gap-2 border-b border-slate-200 py-3 hover:text-blue-700"
        >
          <span>{row.invoiceNumber}</span>
          <strong>{formatCurrency(row.amount)}</strong>
        </Link>
      ))}
      <Link href="/invoices" onClick={close} className="mt-3 block text-blue-700">
        All invoices
      </Link>
    </section>
  );
}
