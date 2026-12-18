import { ledgerPage, type LedgerPageProps } from "@/lib/ledger";
import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { ExpensesClient } from "@/components/expenses/ExpensesClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { listExpensesAction } from "@/server/actions/expenses";

export const metadata: Metadata = {
  title: "Operational Expenses",
  description:
    "Record stone crusher spare parts, electricity bills, quarry royalties, maintenance, and overhead expenses.",
};

export default async function ExpensesPage({ searchParams }: LedgerPageProps) {
  const query = await searchParams;
  const page = ledgerPage(query.page);
  const session = await requirePageSession();
  const result = await listExpensesAction(page);

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {!result.ok && <DatabaseNotice isDbDisconnected={result.isDbDisconnected} error={result.error} />}
      <ExpensesClient
        page={page}
        total={result.ok ? result.data.total : 0}
        filter={query.status}
        searchText={query.search}
        timezone={session.timezone}
        initialExpenses={result.ok ? result.data.rows : []}
      />
    </AppShell>
  );
}
