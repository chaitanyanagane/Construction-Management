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

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; date?: string }>;
}) {
  const session = await requirePageSession();
  const { period, date } = await searchParams;
  const result = await getReportsSnapshotAction(period, date);

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      <form className="flex flex-wrap items-end gap-3 mb-4 text-sm print:hidden">
        <label>
          Report period
          <select
            className="block bg-white rounded-lg border p-2"
            name="period"
            defaultValue={period || "all"}
          >
            <option value="all">All dates</option>
            <option value="daily">Daily</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </label>
        <label>
          Date in period
          <input
            className="block bg-white rounded-lg border p-2"
            type="date"
            name="date"
            required
            defaultValue={date || (result.ok ? result.data.asOf : "")}
          />
        </label>
        <button className="bg-blue-700 rounded-lg px-4 py-2 text-white">View report</button>
      </form>
      {!result.ok && <DatabaseNotice isDbDisconnected={result.isDbDisconnected} error={result.error} />}
      {result.ok && <ReportsClient snapshot={result.data} />}
    </AppShell>
  );
}
