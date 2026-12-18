import { operationsReady } from "@/lib/db/operationsReady";
import { prisma } from "@/lib/db/client";
import { notFound } from "next/navigation";
import { listRatesOverviewAction } from "@/server/actions/rates";
import { hasPermission } from "@/lib/permissions";
import React from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { NewInvoiceClient } from "@/components/invoices/NewInvoiceClient";
import { DatabaseNotice } from "@/components/shared/DatabaseNotice";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { listCustomersAction } from "@/server/actions/customers";
import { listMaterialsAction } from "@/server/actions/materials";
import { getOrgSettingsAction } from "@/server/actions/settings";

export const metadata: Metadata = {
  title: "Create Dispatch Invoice",
  description:
    "Generate new GST tax invoices or non-GST supply bills with automatic CGST, SGST, IGST, and round-off calculation.",
};

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ customer?: string; trip?: string }>;
}) {
  const { customer, trip: tripId } = await searchParams;
  const session = await requirePageSession();
  if (!hasPermission(session.role, "invoices:create")) notFound();
  const organizationId = session.organizationId;
  const ready = await operationsReady(prisma);
  const trip =
    ready && tripId && hasPermission(session.role, "dispatch:manage")
      ? await prisma.dispatchTrip.findFirst({
          where: { organizationId, id: tripId, status: "Delivered", invoiceId: null },
          select: {
            id: true,
            number: true,
            materialId: true,
            quantity: true,
            customerId: true,
            registration: true,
            rate: true,
          },
        })
      : null;
  if (tripId && !trip) notFound();
  const changes = !ready
    ? []
    : await prisma.contractPrice.findMany({
        where: { organizationId },
        select: { customerId: true, materialId: true, rate: true, day: true },
        orderBy: { day: "desc" },
      });
  const [customersRes, materialsRes, orgRes, ratesRes] = await Promise.all([
    listCustomersAction(),
    listMaterialsAction(),
    getOrgSettingsAction(),
    listRatesOverviewAction(),
  ]);

  const errorRes = !customersRes.ok
    ? customersRes
    : !materialsRes.ok
      ? materialsRes
      : !ratesRes.ok
        ? ratesRes
        : !orgRes.ok
          ? orgRes
          : null;

  return (
    <AppShell orgName={session.orgName} userName={session.name} userRole={session.role}>
      {errorRes && <DatabaseNotice isDbDisconnected={errorRes.isDbDisconnected} error={errorRes.error} />}
      {!errorRes && (
        <NewInvoiceClient
          initialCustomer={trip?.customerId ?? customer}
          trip={
            trip
              ? { ...trip, rate: trip.rate ? Number(trip.rate) : null, quantity: Number(trip.quantity) }
              : undefined
          }
          changes={changes.map((c) => ({ ...c, rate: c.rate === null ? null : Number(c.rate) }))}
          timezone={session.timezone}
          history={ratesRes.ok ? ratesRes.data.history : []}
          canOverride={hasPermission(session.role, "rates:update")}
          customers={customersRes.ok ? customersRes.data : []}
          materials={materialsRes.ok ? materialsRes.data : []}
          supplierStateCode={orgRes.ok ? orgRes.data.stateCode : "27"}
        />
      )}
    </AppShell>
  );
}
