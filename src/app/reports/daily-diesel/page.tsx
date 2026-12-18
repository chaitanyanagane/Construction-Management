import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { DailyDieselClient } from "@/components/reports/DailyDieselClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import { listDieselAction } from "@/server/actions/diesel";

export const metadata: Metadata = {
  title: "Daily Diesel Report",
  description:
    "Daily equipment-wise operational diesel consumption and fuel cost report for quarry vehicles and plant machinery.",
};

export default async function DailyDieselReportPage() {
  const session = await requirePageSession();
  const tz = session.timezone;
  const { start, end } = getDayBoundsInTimezone(tz);

  const result = await listDieselAction({
    fromDate: start.toISOString(),
    toDate: end.toISOString(),
  });

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {!result.ok && <DatabaseNotice isDbDisconnected={result.isDbDisconnected} error={result.error} />}
      {result.ok && <DailyDieselClient entries={result.data.entries} />}
    </AppShell>
  );
}
