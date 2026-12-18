"use server";
import { pageWindow } from "@/lib/ledger";
import type { Prisma } from "@prisma/client";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { recordPaymentSchema, reversePaymentSchema } from "@/lib/validation/schemas";
import {
  recordPaymentTransactional,
  reversePaymentTransactional,
  type PaymentAllocationResult,
} from "@/server/services/paymentService";
import { decimalToNumber } from "@/server/services/types";
import { actionErr, actionOk, handleActionError, type ActionResult } from "./actionResult";

export interface PaymentDTO {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  customerName: string;
  amount: number;
  method: "CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE";
  referenceNumber: string | null;
  paidAt: string;
  notes: string | null;
  isReversed: boolean;
  reversalReason: string | null;
}

/**
 * Lists recent payments and reversals for the organization.
 */
export async function listPaymentsAction(
  page = 1,
): Promise<ActionResult<{ rows: PaymentDTO[]; total: number }>> {
  try {
    const session = await requirePermission("payments:read");

    const where: Prisma.PaymentWhereInput = { organizationId: session.organizationId };
    const total = await prisma.payment.count({ where });
    const rows = await prisma.payment.findMany({
      where,
      ...pageWindow(page),
      include: {
        invoice: {
          select: {
            invoiceNumber: true,
            customer: { select: { name: true } },
          },
        },
      },
      orderBy: [{ paidAt: "desc" }, { id: "desc" }],
    });

    return actionOk({
      total,
      rows: rows.map((p) => ({
        id: p.id,
        invoiceId: p.invoiceId,
        invoiceNumber: p.invoice.invoiceNumber,
        customerName: p.invoice.customer.name,
        amount: decimalToNumber(p.amount),
        method: p.method,
        referenceNumber: p.referenceNumber,
        paidAt: p.paidAt.toISOString(),
        notes: p.notes,
        isReversed: p.isReversed,
        reversalReason: p.reversalReason,
      })),
    });
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Records a verified customer payment against an issued invoice.
 */
export async function recordPaymentAction(input: unknown): Promise<ActionResult<PaymentAllocationResult>> {
  try {
    const session = await requirePermission("payments:create");
    const parsed = recordPaymentSchema.safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid payment input.");
    }

    const result = await recordPaymentTransactional(
      prisma,
      {
        userId: session.id,
        organizationId: session.organizationId,
        role: session.role,
      },
      {
        invoiceId: parsed.data.invoiceId,
        amount: parsed.data.amount,
        method: parsed.data.method,
        referenceNumber: parsed.data.referenceNumber,
        paidAt: new Date(),
        notes: parsed.data.notes,
        idempotencyKey: parsed.data.idempotencyKey,
      },
    );

    revalidatePath("/payments");
    revalidatePath("/invoices");
    revalidatePath(`/invoices/${parsed.data.invoiceId}`);
    revalidatePath("/customers");
    revalidatePath("/dashboard");

    return actionOk(result);
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Performs an audited reversal of a payment without deleting ledger history.
 */
export async function reversePaymentAction(input: unknown): Promise<ActionResult<PaymentAllocationResult>> {
  try {
    const session = await requirePermission("payments:reverse");
    const parsed = reversePaymentSchema.safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid reversal input.");
    }

    const result = await reversePaymentTransactional(
      prisma,
      {
        userId: session.id,
        organizationId: session.organizationId,
        role: session.role,
      },
      parsed.data.paymentId,
      parsed.data.reversalReason,
    );

    revalidatePath("/payments");
    revalidatePath("/invoices");
    revalidatePath(`/invoices/${result.invoiceId}`);
    revalidatePath("/customers");
    revalidatePath("/dashboard");

    return actionOk(result);
  } catch (error) {
    return handleActionError(error);
  }
}
