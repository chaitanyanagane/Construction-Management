import type { Prisma } from "@prisma/client";
import { assertPermission } from "@/lib/permissions";
import { ServiceError, type ServiceActor } from "./types";
import type { CreateInvoiceRequest } from "./invoiceTypes";

/** Claim an unbilled delivery inside invoice issuance. A failed match rolls back the entire invoice. */
export async function linkTrip(
  tx: Prisma.TransactionClient,
  actor: ServiceActor,
  { tripId, invoiceDate, customerId, status }: CreateInvoiceRequest,
  invoiceId: string,
  resolvedLines: { materialId: string | null; quantity: number; unit: string }[],
) {
  const isDraft = status === "DRAFT";
  if (!tripId) return;
  assertPermission(actor.role, "dispatch:manage");
  const line = resolvedLines[0];
  if (isDraft || resolvedLines.length !== 1 || !line.materialId)
    throw new ServiceError("VALIDATION", "Issue one matching load per challan.");
  const linked = await tx.dispatchTrip.updateMany({
    where: {
      id: tripId,
      organizationId: actor.organizationId,
      invoiceId: null,
      status: "Delivered",
      customerId: customerId,
      materialId: line.materialId,
      quantity: line.quantity,
      unit: line.unit,
      day: { lte: invoiceDate.toISOString().slice(0, 10) },
    },
    data: { invoiceId: invoiceId },
  });
  if (!linked.count)
    throw new ServiceError("CONFLICT", "Check the delivery, date and load. This challan may already be billed.");
}
