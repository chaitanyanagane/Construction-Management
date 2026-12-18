"use client";

import Link from "next/link";
import { CustomerDialog } from "./CustomerDialog";
import { useSearchParams } from "next/navigation";
import React, { useState } from "react";
import { Plus, Search, Phone, MessageCircle, Pencil } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { WhatsAppShareModal, type WhatsAppShareContext } from "@/components/modals/WhatsAppShareModal";
import { toggleCustomerActiveAction, type CustomerDTO } from "@/server/actions/customers";

interface CustomersClientProps {
  initialCustomers: CustomerDTO[];
  orgName: string;
}

const PAGE_SIZE = 15;

/**
 * Customer directory & contractor balances with Create, Edit, Active Toggle, and Pagination.
 */
export function CustomersClient({ initialCustomers, orgName }: CustomersClientProps) {
  const [customers, setCustomers] = useState<CustomerDTO[]>(initialCustomers);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const createNew = useSearchParams().get("new") === "1";
  const [editing, setEditing] = useState<CustomerDTO | null | undefined>(createNew ? null : undefined);
  const [error, setError] = useState<string | null>(null);
  const [whatsAppContext, setWhatsAppContext] = useState<WhatsAppShareContext | null>(null);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      (c.gstin && c.gstin.toLowerCase().includes(search.toLowerCase())),
  );

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleToggleActive = async (id: string) => {
    setError(null);
    const res = await toggleCustomerActiveAction(id);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setCustomers(customers.map((c) => (c.id === id ? { ...c, isActive: res.data.isActive } : c)));
  };

  const openReminder = (cust: CustomerDTO) => {
    setWhatsAppContext({
      mode: "REMINDER",
      businessName: orgName,
      defaultPhone: cust.phone,
      customerName: cust.name,
      outstandingBalance: cust.outstandingBalance,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Customer Accounts &amp; Contractor Directory
            </h1>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-blue-800">
              {customers.length} Accounts
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage buyers, GSTIN credentials, duplicate safeguards, and live outstanding balances.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditing(null)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add Customer</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="relative">
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search customers by name, mobile, or 15-digit GSTIN..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 pl-9 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-hidden"
        />
        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Customer / Contractor</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">GSTIN</th>
                <th className="py-3 px-4 text-right">Billed Total</th>
                <th className="py-3 px-4 text-right">Outstanding Due</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No customer accounts found.
                  </td>
                </tr>
              ) : (
                paged.map((c) => (
                  <tr
                    key={c.id}
                    className={c.isActive ? "hover:bg-slate-50 transition-colors" : "bg-slate-50/70 opacity-70"}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Link href={"/customers/" + c.id} className="font-semibold text-blue-700 hover:underline">
                          {c.name}
                          <span className="block text-xs">View ledger →</span>
                        </Link>
                        {!c.isActive && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                            INACTIVE
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate max-w-xs">{c.billingAddress}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <div className="flex items-center gap-1">
                        <Phone className="h-3 w-3 text-slate-400" />
                        <span>{c.phone}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-700">{c.gstin || "Unregistered"}</td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-800">
                      {formatCurrency(c.totalBilled)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-rose-600">
                      {formatCurrency(c.outstandingBalance)}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditing(c)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(c.id)}
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-800"
                      >
                        {c.isActive ? "Deactivate" : "Enable"}
                      </button>
                      <button
                        type="button"
                        onClick={() => openReminder(c)}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-3 w-3" />
                        <span>Remind</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <PaginationControls page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
      </div>

      {editing !== undefined && (
        <CustomerDialog
          customer={editing ?? undefined}
          close={() => setEditing(undefined)}
          saved={(record) => {
            setCustomers((prev) =>
              editing ? prev.map((c) => (c.id === record.id ? record : c)) : [record, ...prev],
            );
            setSearch("");
            setPage(1);
          }}
        />
      )}
      <WhatsAppShareModal
        isOpen={!!whatsAppContext}
        onClose={() => setWhatsAppContext(null)}
        context={whatsAppContext}
      />
    </div>
  );
}
