import { operationsReady } from "@/lib/db/operationsReady";
import { withBalanceLock } from "./balanceTransaction";
import type { InvoiceStatus, PrismaClient } from "@prisma/client";
import { assertPermission } from "@/lib/permissions";

import { decimalToNumber, ServiceError, type ServiceActor } from "./types";

/**
 * Cancels an issued/draft invoice when zero active (non-reversed) payments exist.
 */
export async function cancelInvoiceTransactional(
  db: PrismaClient,
  actor: ServiceActor,
  invoiceId: string,
  reason: string,
): Promise<{ id: string; status: InvoiceStatus }> {
  assertPermission(actor.role, "invoices:cancel");

  if (!reason.trim()) {
    throw new ServiceError("VALIDATION", "Cancellation reason is required.");
  }

  return withBalanceLock(db, async (tx) => {
    const invoice = await tx.invoice.findFirst({
      include: { trip: await operationsReady(tx) },
      where: {
        id: invoiceId,
        organizationId: actor.organizationId,
      },
    });

    if (!invoice) {
      throw new ServiceError("NOT_FOUND", "Invoice not found.");
    }
    if (invoice.status === "CANCELLED") {
      throw new ServiceError("CONFLICT", "Invoice is already cancelled.");
    }

    const activePayments = await tx.payment.findMany({
      where: {
        invoiceId: invoice.id,
        organizationId: actor.organizationId,
        isReversed: false,
      },
    });

    const netPaid = activePayments.reduce((sum, payment) => sum + decimalToNumber(payment.amount), 0);

    if (netPaid > 0) {
      throw new ServiceError(
        "CONFLICT",
        "Cannot cancel an invoice with active payments. Reverse all payments first.",
      );
    }

    const updated = await tx.invoice.update({
      where: { id: invoice.id },
      data: {
        status: "CANCELLED",
        balanceDue: 0,
      },
    });

    if (invoice.trip)
      await tx.dispatchTrip.updateMany({
        where: { organizationId: actor.organizationId, invoiceId },
        data: { invoiceId: null },
      });
    await tx.auditLog.create({
      data: {
        organizationId: actor.organizationId,
        userId: actor.userId,
        action: "INVOICE_CANCELLED",
        entityType: "Invoice",
        entityId: invoice.id,
        metadata: JSON.stringify({
          invoiceNumber: invoice.invoiceNumber,
          reason: reason.trim(),
        }),
      },
    });

    return {
      id: updated.id,
      status: updated.status,
    };
  });
}
