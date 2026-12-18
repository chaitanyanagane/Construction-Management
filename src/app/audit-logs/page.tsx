import { ledgerPage, type LedgerPageProps } from "@/lib/ledger";
import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { AuditLogsClient } from "@/components/audit/AuditLogsClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { listAuditLogsAction } from "@/server/actions/auditLogs";

export const metadata: Metadata = {
  title: "Security & Audit Logs",
  description:
    "Review immutable security and operational audit trails for authentication, rate changes, invoices, payments, and settings.",
};

export default async function AuditLogsPage({ searchParams }: LedgerPageProps) {
  const query = await searchParams;
  const page = ledgerPage(query.page);
  const session = await requirePageSession();
  const result = await listAuditLogsAction(query.status, page);

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {!result.ok && <DatabaseNotice isDbDisconnected={result.isDbDisconnected} error={result.error} />}
      <AuditLogsClient
        page={page}
        total={result.ok ? result.data.total : 0}
        filter={query.status}
        searchText={query.search}
        initialLogs={result.ok ? result.data.rows : []}
      />
    </AppShell>
  );
}
