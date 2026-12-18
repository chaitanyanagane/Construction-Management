import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { MonthlyDieselClient } from "@/components/reports/MonthlyDieselClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { getMonthBoundsInTimezone } from "@/lib/formatting/timezone";
import { listDieselAction } from "@/server/actions/diesel";

export const metadata: Metadata = {
  title: "Monthly Diesel Reconciliation",
  description:
    "30-day diesel tank stock reconciliation and vehicle vs crusher plant fuel consumption report.",
};

export default async function MonthlyDieselReportPage() {
  const session = await requirePageSession();
  const tz = session.timezone;
  const { start, end } = getMonthBoundsInTimezone(tz);

  const result = await listDieselAction({
    fromDate: start.toISOString(),
    toDate: end.toISOString(),
  });

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {!result.ok && <DatabaseNotice isDbDisconnected={result.isDbDisconnected} error={result.error} />}
      {result.ok && (
        <MonthlyDieselClient timezone={tz} entries={result.data.entries} summary={result.data.summary} />
      )}
    </AppShell>
  );
}
