"use client";
import { useState } from "react";
import { CustomerDialog } from "../customers/CustomerDialog";
import type { CustomerDTO } from "@/server/actions/customers";
import { formatCurrency } from "@/lib/utils";

interface Props {
  customers: CustomerDTO[];
  selected: string;
  select: (id: string) => void;
  add: (customer: CustomerDTO) => void;
}

/** Search active accounts or create one without discarding work on the invoice. */
export function CustomerPicker({ customers, selected, select, add }: Props) {
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState(false);
  const current = customers.find((c) => c.id === selected);
  const term = query.trim().toLowerCase();
  const results = customers
    .filter((c) => [c.name, c.phone, c.gstin].some((field) => field?.toLowerCase().includes(term)))
    .slice(0, 8);
  function choose(id: string) {
    select(id);
    setQuery("");
    setOpen(false);
  }
  return (
    <div
      className="relative sm:col-span-2"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="mb-1 flex items-center justify-between">
        <label htmlFor="customer-search" className="font-semibold">
          Customer
        </label>
        <button
          type="button"
          className="font-semibold text-blue-700 hover:underline"
          onClick={() => setCreating(true)}
        >
          + Add customer
        </button>
      </div>
      {current ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3">
          <div className="min-w-0 break-words">
            <strong>{current.name}</strong>
            <p className="mt-1 text-slate-600">
              {current.phone} · Due {formatCurrency(current.outstandingBalance)}
            </p>
          </div>
          <button type="button" onClick={() => choose("")} className="font-semibold text-blue-700">
            Change
          </button>
        </div>
      ) : (
        <>
          <input
            id="customer-search"
            autoComplete="off"
            placeholder="Name, phone or GSTIN"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
              if (e.key === "Enter" && open && results.length === 1) choose(results[0].id);
            }}
            className="w-full rounded-lg border border-slate-300 p-3"
          />
          {open && (
            <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
              {!results.length && <p className="p-3">No matching active customers.</p>}
              {results.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(c.id)}
                  className="block w-full border-b border-slate-100 p-3 text-left hover:bg-blue-50 focus:bg-blue-50"
                >
                  <strong>{c.name}</strong>
                  <span className="block text-slate-600">
                    {c.phone} · {c.gstin || "No GSTIN"}
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {creating && (
        <CustomerDialog
          close={() => setCreating(false)}
          saved={(c) => {
            add(c);
            choose(c.id);
          }}
        />
      )}
    </div>
  );
}
