import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { InvoiceDetailClient } from "@/components/invoices/InvoiceDetailClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { getInvoiceDetailAction } from "@/server/actions/invoices";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const result = await getInvoiceDetailAction(id);
  if (result.ok) {
    return {
      title: `Invoice #${result.data.invoiceNumber}`,
      description: `Tax invoice details, line items, GST breakdown, and payment status for ${result.data.customerName}.`,
    };
  }
  return {
    title: "Invoice Details",
    description:
      "Inspect dispatch invoice details, GST tax breakdown, PDF export, and payment allocation.",
  };
}

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requirePageSession();
  const { id } = await params;
  const result = await getInvoiceDetailAction(id);

  return (
    <AppShell
      orgName={session.orgName}
      userName={session.name}
      userRole={session.role}
    >
      {!result.ok && (
        <DatabaseNotice
          isDbDisconnected={result.isDbDisconnected}
          error={result.error}
        />
      )}
      <InvoiceDetailClient initialInvoice={result.ok ? result.data : null} />
    </AppShell>
  );
}
