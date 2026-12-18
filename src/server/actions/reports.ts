"use server";
import { reportPeriod } from "@/lib/formatting/period";
import { ageBalances } from "@/lib/formatting/reports";
import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";

import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { decimalToNumber } from "@/server/services/types";
import { roundCurrency } from "@/lib/tax/engine";
import { actionOk, handleActionError, type ActionResult } from "./actionResult";

export interface MaterialSalesSummary {
  material: string;
  quantity: number;
  unit: string;
  taxableRevenue: number;
  gstAmount: number;
}

export interface CustomerDueSummary {
  id: string;
  customer: string;
  phone: string;
  totalBilled: number;
  collected: number;
  due: number;
  aging: number[];
}

export interface ReportsSnapshotDTO {
  periodLabel: string;
  asOf: string;
  salesByMaterial: MaterialSalesSummary[];
  customerDues: CustomerDueSummary[];
  totalExpense: number;
}

/**
 * Generates live material sales and customer aging analytics scoped to the organization.
 */
export async function getReportsSnapshotAction(
  period = "all",
  date?: string,
): Promise<ActionResult<ReportsSnapshotDTO>> {
  try {
    const session = await requirePermission("reports:view_sales");

    const asOf = getDayBoundsInTimezone(session.timezone).dateLabel;
    const { range, label } = reportPeriod(period, date || asOf, session.timezone);
    const [invoices, customers, expenses] = await Promise.all([
      prisma.invoice.findMany({
        where: {
          organizationId: session.organizationId,
          invoiceDate: range,
          status: { notIn: ["DRAFT", "CANCELLED"] },
        },
        include: { items: true },
      }),
      prisma.customer.findMany({
        where: { organizationId: session.organizationId },
        include: {
          invoices: {
            where: { invoiceDate: range, status: { notIn: ["DRAFT", "CANCELLED"] } },
            select: { invoiceDate: true, total: true, paidAmount: true, balanceDue: true },
          },
        },
      }),
      prisma.expense.findMany({
        where: { organizationId: session.organizationId, date: range },
        select: { amount: true },
      }),
    ]);

    const materialMap = new Map<string, MaterialSalesSummary>();
    for (const inv of invoices) {
      for (const item of inv.items) {
        const key = `${item.descriptionSnapshot}__${item.unit}`;
        const existing = materialMap.get(key) ?? {
          material: item.descriptionSnapshot,
          quantity: 0,
          unit: item.unit,
          taxableRevenue: 0,
          gstAmount: 0,
        };
        existing.quantity = Number((existing.quantity + decimalToNumber(item.quantity)).toFixed(3));
        existing.taxableRevenue = roundCurrency(existing.taxableRevenue + decimalToNumber(item.taxableValue));
        existing.gstAmount = roundCurrency(existing.gstAmount + decimalToNumber(item.taxAmount));
        materialMap.set(key, existing);
      }
    }

    const customerDues: CustomerDueSummary[] = customers
      .map((c) => {
        const totalBilled = roundCurrency(c.invoices.reduce((s, inv) => s + decimalToNumber(inv.total), 0));
        const collected = roundCurrency(
          c.invoices.reduce((s, inv) => s + decimalToNumber(inv.paidAmount), 0),
        );
        const due = roundCurrency(c.invoices.reduce((s, inv) => s + decimalToNumber(inv.balanceDue), 0));
        return {
          id: c.id,
          customer: c.name,
          phone: c.phone,
          totalBilled,
          collected,
          due,
          aging: ageBalances(c.invoices, asOf, session.timezone),
        };
      })
      .filter((c) => c.totalBilled > 0)
      .sort((a, b) => b.due - a.due);

    const totalExpense = roundCurrency(expenses.reduce((s, e) => s + decimalToNumber(e.amount), 0));

    return actionOk({
      periodLabel: label,
      asOf,
      salesByMaterial: Array.from(materialMap.values()).sort((a, b) => b.taxableRevenue - a.taxableRevenue),
      customerDues,
      totalExpense,
    });
  } catch (error) {
    return handleActionError(error);
  }
}
