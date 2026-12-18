import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { SettingsClient } from "@/components/settings/SettingsClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import {
  getOrgSettingsAction,
  type OrgSettingsDTO,
} from "@/server/actions/settings";

export const metadata: Metadata = {
  title: "Business & GST Settings",
  description:
    "Configure organization identity, compressed company logo, GSTIN, state code, invoice series prefix, and fuel defaults.",
};

export default async function SettingsPage() {
  const session = await requirePageSession();
  const result = await getOrgSettingsAction();

  const fallback: OrgSettingsDTO = {
    id: session.organizationId,
    name: session.orgName,
    logoUrl: null,
    address: "",
    phone: "",
    email: session.email,
    gstin: "",
    stateCode: "27",
    currency: "INR",
    timezone: "Asia/Kolkata",
    invoicePrefix: "INV",
    defaultDieselRate: 90,
  };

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
      <SettingsClient initialSettings={result.ok ? result.data : fallback} />
    </AppShell>
  );
}
