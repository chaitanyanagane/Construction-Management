"use server";
import { dashboardActivity } from "@/server/services/dashboardActivity";
import { effectiveAt } from "@/lib/formatting/rates";

import { prisma } from "@/lib/db/client";
import { hasPermission } from "@/lib/permissions";
import { requirePermission } from "@/lib/auth/session";
import { summarizeDieselEntries } from "@/server/services/dieselService";
import { decimalToNumber } from "@/server/services/types";
import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import { roundCurrency } from "@/lib/tax/engine";
import { actionOk, handleActionError, type ActionResult } from "./actionResult";
import type { MaterialDTO } from "./materials";
import type { InvoiceDetailDTO, InvoiceListItemDTO } from "./invoices";

export interface DashboardSnapshotDTO {
  dieselAllowed: boolean;
  activity: Awaited<ReturnType<typeof dashboardActivity>>;
  dues: { id: string; name: string; amount: number }[];
  kpis: {
    todayDieselExpense: number;
    todayDieselLitres: number;
    outstandingBalance: number;
  };
  materials: MaterialDTO[];
  recentInvoices: InvoiceListItemDTO[];
  featuredInvoice: InvoiceDetailDTO | null;
  vehicleDieselSummary: Array<{
    vehicleId: string;
    registrationNumber: string;
    vehicleType: string;
    litres: number;
    fuelExpense: number;
  }>;
  organization: {
    name: string;
    timezone: string;
    gstin: string;
    phone: string;
    address: string;
  };
}

/**
 * Loads live PostgreSQL dashboard KPIs, materials, recent invoices,
 * diesel summary, and featured invoice preview for the authenticated organization.
 */
export async function getDashboardSnapshotAction(): Promise<ActionResult<DashboardSnapshotDTO>> {
  try {
    const session = await requirePermission("reports:view_sales");
    const dieselAllowed = hasPermission(session.role, "diesel:read");

    const org = await prisma.organization.findUnique({
      where: { id: session.organizationId },
      select: {
        name: true,
        timezone: true,
        gstin: true,
        phone: true,
        address: true,
        logoUrl: true,
      },
    });

    const now = new Date();
    const zone = org?.timezone || "Asia/Kolkata";
    const { start, end } = getDayBoundsInTimezone(zone, now);

    const [activity, outstandingInvoices, todayDiesel, materials, recentInvoices, vehicles] = await Promise.all([
      dashboardActivity(session.organizationId, zone, dieselAllowed, now),
      prisma.invoice.findMany({
        where: {
          organizationId: session.organizationId,
          status: { in: ["ISSUED", "PARTIAL"] },
        },
        select: { balanceDue: true, customerId: true, customer: { select: { name: true } } },
      }),
      !dieselAllowed
        ? []
        : prisma.dieselEntry.findMany({
            where: {
              organizationId: session.organizationId,
              date: { gte: start, lte: end },
            },
            select: { entryType: true, litres: true, totalCost: true },
          }),
      prisma.material.findMany({
        where: { organizationId: session.organizationId, isActive: true },
        include: {
          rates: {
            where: effectiveAt(new Date()),
            orderBy: { effectiveFrom: "desc" },
            take: 1,
          },
        },
        orderBy: { name: "asc" },
        take: 10,
      }),
      prisma.invoice.findMany({
        where: { organizationId: session.organizationId },
        include: {
          customer: { select: { name: true, phone: true, billingAddress: true } },
          items: true,
          payments: { orderBy: { paidAt: "desc" } },
        },
        orderBy: [{ invoiceDate: "desc" }, { createdAt: "desc" }],
        take: 6,
      }),
      !dieselAllowed
        ? []
        : prisma.vehicle.findMany({
            where: { organizationId: session.organizationId, isActive: true },
            include: {
              dieselEntries: {
                where: { entryType: "FUEL_ISSUED_VEHICLE", date: { gte: start, lte: end } },
                select: { litres: true, totalCost: true },
              },
            },
            orderBy: { registrationNumber: "asc" },
            take: 6,
          }),
    ]);

    const balances = new Map<string, { id: string; name: string; amount: number }>();
    for (const inv of outstandingInvoices) {
      const row = balances.get(inv.customerId) ?? { id: inv.customerId, name: inv.customer.name, amount: 0 };
      row.amount = roundCurrency(row.amount + Number(inv.balanceDue));
      balances.set(row.id, row);
    }
    const outstandingBalance = roundCurrency(
      outstandingInvoices.reduce((sum, inv) => sum + decimalToNumber(inv.balanceDue), 0),
    );

    const dieselSummary = summarizeDieselEntries(
      todayDiesel.map((d) => ({
        entryType: d.entryType,
        litres: decimalToNumber(d.litres),
        totalCost: decimalToNumber(d.totalCost),
      })),
    );

    const mappedInvoices: InvoiceListItemDTO[] = recentInvoices.map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      customerId: inv.customerId,
      customerName: inv.customer.name,
      materialSummary: inv.items.map((i) => i.descriptionSnapshot).join(", ") || "Aggregate",
      totalQuantity: inv.items.reduce((sum, i) => sum + decimalToNumber(i.quantity), 0),
      unitSummary: inv.items[0]?.unit ?? "Brass",
      invoiceDate: inv.invoiceDate.toISOString(),
      invoiceType: inv.invoiceType,
      status: inv.status,
      total: decimalToNumber(inv.total),
      paidAmount: decimalToNumber(inv.paidAmount),
      balanceDue: decimalToNumber(inv.balanceDue),
    }));

    const first = recentInvoices[0];
    const featuredInvoice: InvoiceDetailDTO | null = first
      ? {
          ...mappedInvoices[0],
          placeOfSupply: first.placeOfSupply,
          supplierGstinSnapshot: first.supplierGstinSnapshot,
          customerGstinSnapshot: first.customerGstinSnapshot,
          customerPhone: first.customer.phone,
          customerAddress: first.customer.billingAddress,
          organization: {
            name: org?.name ?? session.orgName,
            address: org?.address ?? null,
            phone: org?.phone ?? null,
            gstin: org?.gstin ?? null,
            logoUrl: org?.logoUrl ?? null,
          },
          subtotal: decimalToNumber(first.subtotal),
          discountTotal: decimalToNumber(first.discountTotal),
          taxableValue: decimalToNumber(first.taxableValue),
          cgst: decimalToNumber(first.cgst),
          sgst: decimalToNumber(first.sgst),
          igst: decimalToNumber(first.igst),
          roundOff: decimalToNumber(first.roundOff),
          notes: first.notes,
          items: first.items.map((item) => ({
            id: item.id,
            descriptionSnapshot: item.descriptionSnapshot,
            quantity: decimalToNumber(item.quantity),
            unit: item.unit,
            rateSnapshot: decimalToNumber(item.rateSnapshot),
            discount: decimalToNumber(item.discount),
            taxRate: decimalToNumber(item.taxRate),
            taxableValue: decimalToNumber(item.taxableValue),
            taxAmount: decimalToNumber(item.taxAmount),
            lineTotal: decimalToNumber(item.lineTotal),
          })),
          payments: first.payments.map((p) => ({
            id: p.id,
            amount: decimalToNumber(p.amount),
            method: p.method,
            referenceNumber: p.referenceNumber,
            paidAt: p.paidAt.toISOString(),
            isReversed: p.isReversed,
            reversalReason: p.reversalReason,
          })),
        }
      : null;

    return actionOk({
      dieselAllowed,
      activity,
      dues: Array.from(balances.values())
        .filter((d) => d.amount > 0)
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5),
      kpis: {
        todayDieselExpense: dieselSummary.consumedExpense,
        todayDieselLitres: dieselSummary.consumedLitres,
        outstandingBalance,
      },
      materials: materials.map((m) => ({
        id: m.id,
        name: m.name,
        code: m.code,
        unit: m.unit,
        description: m.description,
        imageUrl: m.imageUrl,
        defaultTaxRate: decimalToNumber(m.defaultTaxRate),
        currentRate: m.rates[0] ? decimalToNumber(m.rates[0].rate) : 0,
        effectiveFrom: m.rates[0] ? m.rates[0].effectiveFrom.toISOString() : null,
        isActive: m.isActive,
      })),
      recentInvoices: mappedInvoices,
      featuredInvoice,
      vehicleDieselSummary: vehicles.map((v) => ({
        vehicleId: v.id,
        registrationNumber: v.registrationNumber,
        vehicleType: v.vehicleType,
        litres: roundCurrency(v.dieselEntries.reduce((sum, d) => sum + decimalToNumber(d.litres), 0)),
        fuelExpense: roundCurrency(v.dieselEntries.reduce((sum, d) => sum + decimalToNumber(d.totalCost), 0)),
      })),
      organization: {
        name: org?.name ?? session.orgName,
        timezone: org?.timezone ?? "Asia/Kolkata",
        gstin: org?.gstin ?? "",
        phone: org?.phone ?? "",
        address: org?.address ?? "",
      },
    });
  } catch (error) {
    return handleActionError(error);
  }
}
