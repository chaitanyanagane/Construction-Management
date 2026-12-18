import { hasPermission } from "@/lib/permissions";
import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { MaterialsClient } from "@/components/materials/MaterialsClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { listMaterialsAction } from "@/server/actions/materials";

export const metadata: Metadata = {
  title: "Materials & Aggregates",
  description:
    "Manage stone crusher aggregate catalog, product codes, measurement units, GST tax slabs, and active selling rates.",
};

export default async function MaterialsPage() {
  const session = await requirePageSession();
  const result = await listMaterialsAction();

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {!result.ok && <DatabaseNotice isDbDisconnected={result.isDbDisconnected} error={result.error} />}
      <MaterialsClient
        canManage={hasPermission(session.role, "materials:update")}
        owner={session.role === "OWNER"}
        initialMaterials={result.ok ? result.data : []}
      />
    </AppShell>
  );
}
