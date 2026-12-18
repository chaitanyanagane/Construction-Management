import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { ReportsClient } from "@/components/reports/ReportsClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { getReportsSnapshotAction } from "@/server/actions/reports";

export const metadata: Metadata = {
  title: "Business & GST Reports",
  description:
    "Analyze aggregate sales by material, GST liability, overhead expenses, and customer aging reports with CSV export.",
};

export default async function ReportsPage() {
  const session = await requirePageSession();
  const result = await getReportsSnapshotAction();

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {!result.ok && <DatabaseNotice isDbDisconnected={result.isDbDisconnected} error={result.error} />}
      {result.ok && <ReportsClient snapshot={result.data} />}
    </AppShell>
  );
}
