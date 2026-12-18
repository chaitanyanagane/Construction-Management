import { ledgerPage, type LedgerPageProps } from "@/lib/ledger";
import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { PaymentsClient } from "@/components/payments/PaymentsClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { listPaymentsAction } from "@/server/actions/payments";
import { listInvoicesAction } from "@/server/actions/invoices";

export const metadata: Metadata = {
  title: "Payments & Receipts",
  description:
    "Record customer UPI, cash, bank transfer, and cheque receipts and manage audited ledger reversals.",
};

export default async function PaymentsPage({ searchParams }: LedgerPageProps) {
  const query = await searchParams;
  const page = ledgerPage(query.page);
  const session = await requirePageSession();
  const [paymentsRes, invoicesRes] = await Promise.all([
    listPaymentsAction(page),
    listInvoicesAction({ openOnly: true }),
  ]);

  const openInvoices = invoicesRes.ok
    ? invoicesRes.data.rows.filter(
        (inv) => (inv.status === "ISSUED" || inv.status === "PARTIAL") && inv.balanceDue > 0,
      )
    : [];

  const errorRes = !paymentsRes.ok ? paymentsRes : !invoicesRes.ok ? invoicesRes : null;

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {errorRes && <DatabaseNotice isDbDisconnected={errorRes.isDbDisconnected} error={errorRes.error} />}
      <PaymentsClient
        page={page}
        total={paymentsRes.ok ? paymentsRes.data.total : 0}
        filter={query.status}
        searchText={query.search}
        initialPayments={paymentsRes.ok ? paymentsRes.data.rows : []}
        openInvoices={openInvoices}
      />
    </AppShell>
  );
}
