import { hasPermission } from "@/lib/permissions";
import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { VehiclesClient } from "@/components/vehicles/VehiclesClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { listVehiclesAction } from "@/server/actions/vehicles";

export const metadata: Metadata = {
  title: "Vehicles & Fleet",
  description:
    "Track quarry tippers, wheel loaders, crusher machinery, and cumulative diesel usage across your fleet.",
};

export default async function VehiclesPage() {
  const session = await requirePageSession();
  const result = await listVehiclesAction();

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {!result.ok && <DatabaseNotice isDbDisconnected={result.isDbDisconnected} error={result.error} />}
      <VehiclesClient
        canManage={hasPermission(session.role, "vehicles:update")}
        initialVehicles={result.ok ? result.data : []}
      />
    </AppShell>
  );
}
