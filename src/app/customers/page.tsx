import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { CustomersClient } from "@/components/customers/CustomersClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { listCustomersAction } from "@/server/actions/customers";

export const metadata: Metadata = {
  title: "Customers & Contractors",
  description:
    "Manage stone crusher customers, contractor GSTIN credentials, billing addresses, and outstanding balances.",
};

export default async function CustomersPage() {
  const session = await requirePageSession();
  const result = await listCustomersAction();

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
      <CustomersClient
        initialCustomers={result.ok ? result.data : []}
        orgName={session.orgName}
      />
    </AppShell>
  );
}
