"use client";

import { useLedger } from "@/components/shared/useLedger";
import { PAGE_SIZE, type LedgerProps } from "@/lib/ledger";
import React from "react";
import { ShieldCheck } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { PaginationControls } from "@/components/shared/PaginationControls";
import type { AuditLogDTO } from "@/server/actions/auditLogs";

interface AuditLogsClientProps extends LedgerProps {
  initialLogs: AuditLogDTO[];
}

/**
 * Immutable security & operational audit log viewer with entity filter and pagination.
 */
export function AuditLogsClient({ page, total, filter, searchText, initialLogs }: AuditLogsClientProps) {
  const entityFilter = filter ?? "ALL";
  const { setPage } = useLedger(filter, searchText);

  const paged = initialLogs;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Security &amp; Compliance Audit Logs
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Tamper-evident record of authentication, rate revisions, invoices, payments, and settings updates.
          </p>
        </div>

        <select
          value={entityFilter}
          onChange={(e) => {
            setPage(1, e.target.value);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="ALL">All Entities</option>
          <option value="Invoice">Invoices</option>
          <option value="Payment">Payments</option>
          <option value="MaterialRate">Material Rates</option>
          <option value="DieselEntry">Diesel Entries</option>
          <option value="Organization">Settings</option>
          <option value="User">Authentication</option>
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No audit log entries recorded yet.
                  </td>
                </tr>
              ) : (
                paged.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {formatDate(log.timestamp)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{log.userName}</div>
                      <div className="text-[11px] text-slate-500">{log.userEmail}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-800 border border-blue-200">
                        <ShieldCheck className="h-3 w-3" />
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{log.entityType}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 max-w-md truncate">
                      {log.metadata || log.entityId}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <PaginationControls page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={setPage} />
      </div>
    </div>
  );
}
