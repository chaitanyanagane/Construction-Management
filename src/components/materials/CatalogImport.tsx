"use client";
import { useState } from "react";
import { catalog } from "@/lib/catalog";
import { importCatalog } from "@/server/actions/catalog";
import { formatCurrency } from "@/lib/utils";

/** Preview price changes before an owner applies them to an existing plant. */
export function CatalogImport() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <details className="rounded-xl bg-white border border-slate-200 p-4 text-sm">
      <summary className="cursor-pointer font-semibold text-teal-800">
        Salunkhe price list · {catalog.length} materials
      </summary>
      <p className="mt-3">
        Adds missing materials and replaces matching active rates per Brass. Disabled products stay disabled.
        Set missing prices with Edit.
      </p>
      <ul className="grid gap-x-6 my-4 sm:grid-cols-2">
        {catalog.map(([code, name, rate]) => (
          <li key={code} className="flex justify-between py-2 border-b border-slate-100">
            {name}
            <strong>{rate ? formatCurrency(rate) : "No price supplied"}</strong>
          </li>
        ))}
      </ul>
      <button
        disabled={busy}
        className="rounded-lg bg-teal-800 px-4 py-2 text-white"
        onClick={async () => {
          if (!confirm("Apply these selling prices now? Existing matching prices will be revised.")) return;
          setBusy(true);
          const message = await importCatalog();
          if (!message) window.location.reload();
          else {
            setError(message);
            setBusy(false);
          }
        }}
      >
        {busy ? "Saving…" : "Apply price list"}
      </button>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
