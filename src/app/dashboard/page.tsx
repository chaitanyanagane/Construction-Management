import { redirect } from "next/navigation";
import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { getDashboardSnapshotAction } from "@/server/actions/dashboard";

export const metadata: Metadata = {
  title: "Operations Dashboard",
  description:
    "Live stone crusher operations dashboard with today's sales, issued invoices, diesel consumption, and customer dues.",
};

export default async function DashboardPage() {
  const session = await requirePageSession();
  if (session.role === "OPERATOR") redirect("/diesel");
  const result = await getDashboardSnapshotAction();

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {!result.ok && <DatabaseNotice isDbDisconnected={result.isDbDisconnected} error={result.error} />}
      {result.ok && <DashboardClient snapshot={result.data} />}
    </AppShell>
  );
}
