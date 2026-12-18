import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { StaffClient } from "@/components/staff/StaffClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { listStaffAction } from "@/server/actions/staff";

export const metadata: Metadata = {
  title: "Staff & Role Permissions",
  description:
    "Manage staff user accounts and role-based access control across owners, managers, accountants, and operators.",
};

export default async function StaffPage() {
  const session = await requirePageSession();
  const result = await listStaffAction();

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
      <StaffClient initialStaff={result.ok ? result.data : []} />
    </AppShell>
  );
}
