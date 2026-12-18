import { ledgerPage, type LedgerPageProps } from "@/lib/ledger";
import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { DieselClient } from "@/components/diesel/DieselClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { listDieselAction } from "@/server/actions/diesel";
import { listVehiclesAction } from "@/server/actions/vehicles";

export const metadata: Metadata = {
  title: "Diesel Tank & Fuel Logs",
  description:
    "Track bulk diesel tank purchases separately from vehicle and crusher plant fuel issuances without double-counting.",
};

export default async function DieselPage({ searchParams }: LedgerPageProps) {
  const query = await searchParams;
  const page = ledgerPage(query.page);
  const session = await requirePageSession();
  const [dieselRes, vehiclesRes] = await Promise.all([listDieselAction({ page }), listVehiclesAction()]);

  const errorRes = !dieselRes.ok ? dieselRes : !vehiclesRes.ok ? vehiclesRes : null;

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {errorRes && <DatabaseNotice isDbDisconnected={errorRes.isDbDisconnected} error={errorRes.error} />}
      {dieselRes.ok && (
        <DieselClient
          timezone={session.timezone}
          page={page}
          total={dieselRes.data.total}
          initialEntries={dieselRes.data.entries}
          initialSummary={dieselRes.data.summary}
          vehicles={vehiclesRes.ok ? vehiclesRes.data.filter((v) => v.isActive) : []}
          defaultRatePerLitre={session.dieselRate ?? 0}
        />
      )}
    </AppShell>
  );
}
