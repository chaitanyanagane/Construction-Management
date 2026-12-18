import { ledgerPage, type LedgerPageProps } from "@/lib/ledger";
import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { InvoicesClient } from "@/components/invoices/InvoicesClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { listInvoicesAction } from "@/server/actions/invoices";

export const metadata: Metadata = {
  title: "Tax Invoices & Dispatch Billing",
  description:
    "Search, filter, preview, and download GST tax invoices and dispatch supply bills for aggregate deliveries.",
};

export default async function InvoicesPage({ searchParams }: LedgerPageProps) {
  const query = await searchParams;
  const page = ledgerPage(query.page);
  const session = await requirePageSession();
  const result = await listInvoicesAction({ page, search: query.search, status: query.status });

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {!result.ok && <DatabaseNotice isDbDisconnected={result.isDbDisconnected} error={result.error} />}
      <InvoicesClient
        page={page}
        total={result.ok ? result.data.total : 0}
        filter={query.status}
        searchText={query.search}
        initialInvoices={result.ok ? result.data.rows : []}
      />
    </AppShell>
  );
}
