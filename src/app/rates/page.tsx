import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { RatesClient } from "@/components/rates/RatesClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { listRatesOverviewAction } from "@/server/actions/rates";
import { listMaterialsAction } from "@/server/actions/materials";

export const metadata: Metadata = {
  title: "Material Selling Rates",
  description:
    "Set and revise effective aggregate selling prices with non-overlapping date ranges and complete rate history.",
};

export default async function RatesPage() {
  const session = await requirePageSession();
  const [ratesRes, materialsRes] = await Promise.all([listRatesOverviewAction(), listMaterialsAction()]);

  const errorRes = !ratesRes.ok ? ratesRes : !materialsRes.ok ? materialsRes : null;

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {errorRes && <DatabaseNotice isDbDisconnected={errorRes.isDbDisconnected} error={errorRes.error} />}
      <RatesClient
        timezone={session.timezone}
        initialActiveRates={ratesRes.ok ? ratesRes.data.activeRates : []}
        initialHistory={ratesRes.ok ? ratesRes.data.history : []}
        materials={materialsRes.ok ? materialsRes.data.filter((m) => m.isActive) : []}
      />
    </AppShell>
  );
}
