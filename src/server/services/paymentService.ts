import { withBalanceLock } from "./balanceTransaction";
import type { InvoiceStatus, PaymentMethod, PrismaClient } from "@prisma/client";
import { assertPermission } from "@/lib/permissions";
import { roundCurrency } from "@/lib/tax/engine";
import { decimalToNumber, ServiceError, type ServiceActor } from "./types";

export interface RecordPaymentInput {
  invoiceId: string;
  amount: number;
  method: PaymentMethod;
  referenceNumber?: string;
  paidAt: Date;
  notes?: string;
  idempotencyKey?: string;
}

export interface PaymentAllocationResult {
  paymentId: string;
  invoiceId: string;
  invoiceNumber: string;
  paidAmount: number;
  balanceDue: number;
  invoiceStatus: InvoiceStatus;
}

function resolveStatusFromBalances(total: number, netPaid: number): InvoiceStatus {
  if (netPaid <= 0) return "ISSUED";
  if (netPaid >= total) return "PAID";
  return "PARTIAL";
}

/**
 * Records a payment against an invoice inside a transaction, preventing
 * duplicate submissions, overpayments, and stale balance drift.
 */
export async function recordPaymentTransactional(
  db: PrismaClient,
  actor: ServiceActor,
  input: RecordPaymentInput,
): Promise<PaymentAllocationResult> {
  assertPermission(actor.role, "payments:create");

  const cleanAmount = roundCurrency(input.amount);
  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
    throw new ServiceError("VALIDATION", "Payment amount must be positive.");
  }

  return withBalanceLock(db, async (tx) => {
    if (input.idempotencyKey) {
      const existing = await tx.payment.findFirst({
        where: {
          organizationId: actor.organizationId,
          idempotencyKey: input.idempotencyKey,
        },
        include: { invoice: true },
      });
      if (existing) {
        return {
          paymentId: existing.id,
          invoiceId: existing.invoiceId,
          invoiceNumber: existing.invoice.invoiceNumber,
          paidAmount: decimalToNumber(existing.invoice.paidAmount),
          balanceDue: decimalToNumber(existing.invoice.balanceDue),
          invoiceStatus: existing.invoice.status,
        };
      }
    }

    const invoice = await tx.invoice.findFirst({
      where: {
        id: input.invoiceId,
        organizationId: actor.organizationId,
      },
    });

    if (!invoice) {
      throw new ServiceError("NOT_FOUND", "Invoice not found.");
    }
    if (invoice.status === "CANCELLED") {
      throw new ServiceError("CONFLICT", "Cannot record payment on a cancelled invoice.");
    }
    if (invoice.status === "DRAFT") {
      throw new ServiceError("CONFLICT", "Issue the draft invoice before recording payment.");
    }

    const trimmedRef = input.referenceNumber?.trim();
    if (trimmedRef) {
      const dupRef = await tx.payment.findFirst({
        where: {
          organizationId: actor.organizationId,
          referenceNumber: trimmedRef,
          isReversed: false,
        },
      });
      if (dupRef) {
        throw new ServiceError("CONFLICT", `A payment with reference "${trimmedRef}" already exists.`);
      }
    }

    const existingActivePayments = await tx.payment.findMany({
      where: {
        organizationId: actor.organizationId,
        invoiceId: invoice.id,
        isReversed: false,
      },
    });

    const invoiceTotal = decimalToNumber(invoice.total);
    const currentPaid = roundCurrency(
      existingActivePayments.reduce((sum, p) => sum + decimalToNumber(p.amount), 0),
    );
    const currentBalance = roundCurrency(Math.max(0, invoiceTotal - currentPaid));

    if (cleanAmount > currentBalance) {
      throw new ServiceError(
        "VALIDATION",
        `Payment amount (₹${cleanAmount}) exceeds remaining balance due (₹${currentBalance}).`,
      );
    }

    const createdPayment = await tx.payment.create({
      data: {
        organizationId: actor.organizationId,
        invoiceId: invoice.id,
        amount: cleanAmount,
        method: input.method,
        referenceNumber: trimmedRef || null,
        paidAt: input.paidAt,
        receivedBy: actor.userId,
        notes: input.notes?.trim() || null,
        idempotencyKey: input.idempotencyKey || null,
      },
    });

    const newPaidAmount = roundCurrency(currentPaid + cleanAmount);
    const newBalanceDue = roundCurrency(Math.max(0, invoiceTotal - newPaidAmount));
    const newStatus = resolveStatusFromBalances(invoiceTotal, newPaidAmount);

    await tx.invoice.update({
      where: { id: invoice.id },
      data: {
        paidAmount: newPaidAmount,
        balanceDue: newBalanceDue,
        status: newStatus,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: actor.organizationId,
        userId: actor.userId,
        action: "PAYMENT_RECORDED",
        entityType: "Payment",
        entityId: createdPayment.id,
        metadata: JSON.stringify({
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          amount: cleanAmount,
          method: input.method,
          newStatus,
        }),
      },
    });

    return {
      paymentId: createdPayment.id,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      paidAmount: newPaidAmount,
      balanceDue: newBalanceDue,
      invoiceStatus: newStatus,
    };
  });
}

/**
 * Reverses a previously recorded payment without deleting financial history,
 * then recalculates the invoice's paidAmount, balanceDue, and status.
 */
export async function reversePaymentTransactional(
  db: PrismaClient,
  actor: ServiceActor,
  paymentId: string,
  reason: string,
): Promise<PaymentAllocationResult> {
  assertPermission(actor.role, "payments:reverse");

  if (!reason.trim()) {
    throw new ServiceError("VALIDATION", "Reversal reason is required.");
  }

  return withBalanceLock(db, async (tx) => {
    const payment = await tx.payment.findFirst({
      where: {
        id: paymentId,
        organizationId: actor.organizationId,
      },
      include: { invoice: true },
    });

    if (!payment) {
      throw new ServiceError("NOT_FOUND", "Payment record not found.");
    }
    if (payment.isReversed) {
      throw new ServiceError("CONFLICT", "Payment has already been reversed.");
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        isReversed: true,
        reversalReason: reason.trim(),
        reversedAt: new Date(),
        reversedBy: actor.userId,
      },
    });

    const remainingActive = await tx.payment.findMany({
      where: {
        organizationId: actor.organizationId,
        invoiceId: payment.invoiceId,
        isReversed: false,
      },
    });

    const invoiceTotal = decimalToNumber(payment.invoice.total);
    const recalculatedPaid = roundCurrency(
      remainingActive.reduce((sum, p) => sum + decimalToNumber(p.amount), 0),
    );
    const recalculatedBalance = roundCurrency(Math.max(0, invoiceTotal - recalculatedPaid));
    const nextStatus =
      payment.invoice.status === "CANCELLED"
        ? "CANCELLED"
        : resolveStatusFromBalances(invoiceTotal, recalculatedPaid);

    await tx.invoice.update({
      where: { id: payment.invoiceId },
      data: {
        paidAmount: recalculatedPaid,
        balanceDue: recalculatedBalance,
        status: nextStatus,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: actor.organizationId,
        userId: actor.userId,
        action: "PAYMENT_REVERSED",
        entityType: "Payment",
        entityId: payment.id,
        metadata: JSON.stringify({
          invoiceId: payment.invoiceId,
          invoiceNumber: payment.invoice.invoiceNumber,
          reversedAmount: decimalToNumber(payment.amount),
          reason: reason.trim(),
          nextStatus,
        }),
      },
    });

    return {
      paymentId: payment.id,
      invoiceId: payment.invoiceId,
      invoiceNumber: payment.invoice.invoiceNumber,
      paidAmount: recalculatedPaid,
      balanceDue: recalculatedBalance,
      invoiceStatus: nextStatus,
    };
  });
}
