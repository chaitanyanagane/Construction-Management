"use server";
import { pageWindow } from "@/lib/ledger";
import type { Prisma } from "@prisma/client";
import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { createInvoiceSchema } from "@/lib/validation/schemas";
import {
  cancelInvoiceTransactional,
  createInvoiceTransactional,
  type CreatedInvoiceSummary,
} from "@/server/services/invoiceService";
import { decimalToNumber } from "@/server/services/types";
import { actionErr, actionOk, handleActionError, type ActionResult } from "./actionResult";

import type { InvoiceDetailDTO, InvoiceListItemDTO } from "./invoiceTypes";
export type { InvoiceDetailDTO, InvoiceListItemDTO } from "./invoiceTypes";

/**
 * Lists organization-scoped invoices with optional search and status filters.
 */
export async function listInvoicesAction(filters?: {
  page?: number;
  openOnly?: boolean;
  search?: string;
  status?: string;
}): Promise<ActionResult<{ rows: InvoiceListItemDTO[]; total: number }>> {
  try {
    const session = await requirePermission("invoices:read");
    const q = filters?.search?.trim();

    const where: Prisma.InvoiceWhereInput = {
      organizationId: session.organizationId,
      ...(filters?.openOnly ? { status: { in: ["ISSUED", "PARTIAL"] }, balanceDue: { gt: 0 } } : {}),
      ...(filters?.status && ["DRAFT", "ISSUED", "PARTIAL", "PAID", "CANCELLED"].includes(filters.status)
        ? {
            status: filters.status as "DRAFT" | "ISSUED" | "PARTIAL" | "PAID" | "CANCELLED",
          }
        : {}),
      ...(q
        ? {
            OR: [
              { invoiceNumber: { contains: q, mode: "insensitive" } },
              {
                customer: {
                  name: { contains: q, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    };
    const total = await prisma.invoice.count({ where });
    const rows = await prisma.invoice.findMany({
      where,
      ...pageWindow(filters?.page),
      include: {
        customer: { select: { name: true } },
        items: { select: { descriptionSnapshot: true, quantity: true, unit: true } },
      },
      orderBy: [{ invoiceDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    });

    const data: InvoiceListItemDTO[] = rows.map((inv) => {
      const materialSummary = inv.items.map((i) => i.descriptionSnapshot).join(", ") || "Aggregate";
      const totalQuantity = inv.items.reduce((sum, i) => sum + decimalToNumber(i.quantity), 0);
      const unitSummary = inv.items[0]?.unit ?? "Brass";

      return {
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        customerId: inv.customerId,
        customerName: inv.customer.name,
        materialSummary,
        totalQuantity,
        unitSummary,
        invoiceDate: inv.invoiceDate.toISOString(),
        invoiceType: inv.invoiceType,
        status: inv.status,
        total: decimalToNumber(inv.total),
        paidAmount: decimalToNumber(inv.paidAmount),
        balanceDue: decimalToNumber(inv.balanceDue),
      };
    });

    return actionOk({ rows: data, total });
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Fetches full immutable invoice detail including line snapshots and payments.
 */
export async function getInvoiceDetailAction(invoiceId: string): Promise<ActionResult<InvoiceDetailDTO>> {
  try {
    const session = await requirePermission("invoices:read");
    const inv = await prisma.invoice.findFirst({
      where: {
        id: invoiceId,
        organizationId: session.organizationId,
      },
      include: {
        organization: {
          select: { name: true, address: true, phone: true, gstin: true, logoUrl: true },
        },
        customer: {
          select: { name: true, phone: true, billingAddress: true },
        },
        items: true,
        payments: {
          orderBy: [{ paidAt: "desc" }, { id: "desc" }],
        },
      },
    });

    if (!inv) {
      return actionErr("Invoice not found.");
    }

    return actionOk({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      customerId: inv.customerId,
      customerName: inv.customer.name,
      customerPhone: inv.customer.phone,
      customerAddress: inv.customer.billingAddress,
      organization: inv.organization,
      materialSummary: inv.items.map((i) => i.descriptionSnapshot).join(", ") || "Aggregate",
      totalQuantity: inv.items.reduce((sum, i) => sum + decimalToNumber(i.quantity), 0),
      unitSummary: inv.items[0]?.unit ?? "Brass",
      invoiceDate: inv.invoiceDate.toISOString(),
      invoiceType: inv.invoiceType,
      status: inv.status,
      placeOfSupply: inv.placeOfSupply,
      supplierGstinSnapshot: inv.supplierGstinSnapshot,
      customerGstinSnapshot: inv.customerGstinSnapshot,
      subtotal: decimalToNumber(inv.subtotal),
      discountTotal: decimalToNumber(inv.discountTotal),
      taxableValue: decimalToNumber(inv.taxableValue),
      cgst: decimalToNumber(inv.cgst),
      sgst: decimalToNumber(inv.sgst),
      igst: decimalToNumber(inv.igst),
      roundOff: decimalToNumber(inv.roundOff),
      total: decimalToNumber(inv.total),
      paidAmount: decimalToNumber(inv.paidAmount),
      balanceDue: decimalToNumber(inv.balanceDue),
      notes: inv.notes,
      items: inv.items.map((item) => ({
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
      payments: inv.payments.map((p) => ({
        id: p.id,
        amount: decimalToNumber(p.amount),
        method: p.method,
        referenceNumber: p.referenceNumber,
        paidAt: p.paidAt.toISOString(),
        isReversed: p.isReversed,
        reversalReason: p.reversalReason,
      })),
    });
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Validates and issues or drafts a GST/Non-GST invoice on the server.
 */
export async function createInvoiceAction(input: unknown): Promise<ActionResult<CreatedInvoiceSummary>> {
  try {
    const session = await requirePermission("invoices:create");
    const parsed = createInvoiceSchema.safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid invoice data.");
    }

    const created = await createInvoiceTransactional(
      prisma,
      {
        userId: session.id,
        organizationId: session.organizationId,
        role: session.role,
      },
      {
        tripId: parsed.data.tripId,
        customerId: parsed.data.customerId,
        invoiceDate: new Date(parsed.data.invoiceDate),
        rateDate: getDayBoundsInTimezone(session.timezone, new Date(parsed.data.invoiceDate)).end,
        invoiceType: parsed.data.invoiceType,
        status: parsed.data.status,
        notes: parsed.data.notes,
        idempotencyKey: parsed.data.idempotencyKey,
        items: parsed.data.items.map((item) => ({
          materialId: item.materialId,
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
          rateOverride: item.override ? item.rate : undefined,
          expectedRate: item.override ? undefined : item.rate,
          discount: item.discount,
          taxRate: item.taxRate,
        })),
      },
    );

    revalidatePath("/dispatch");
    revalidatePath("/invoices");
    revalidatePath("/dashboard");
    revalidatePath("/customers");

    return actionOk(created);
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Cancels an invoice when permitted and no active payments remain.
 */
export async function cancelInvoiceAction(
  invoiceId: string,
  reason: string,
): Promise<ActionResult<{ id: string; status: string }>> {
  try {
    const session = await requirePermission("invoices:cancel");
    const result = await cancelInvoiceTransactional(
      prisma,
      {
        userId: session.id,
        organizationId: session.organizationId,
        role: session.role,
      },
      invoiceId,
      reason,
    );

    revalidatePath("/dispatch");
    revalidatePath("/invoices");
    revalidatePath(`/invoices/${invoiceId}`);
    revalidatePath("/dashboard");

    return actionOk(result);
  } catch (error) {
    return handleActionError(error);
  }
}
