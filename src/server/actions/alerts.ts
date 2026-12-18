"use server";

import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { actionOk, handleActionError } from "./actionResult";

export interface BalanceAlert {
  id: string;
  invoiceNumber: string;
  amount: number;
}

/** Load only the largest open balances when the invoice alerts menu is opened. */
export async function getBalanceAlerts() {
  try {
    const { organizationId } = await requirePermission("invoices:read");
    const rows = await prisma.invoice.findMany({
      where: { organizationId, status: { in: ["ISSUED", "PARTIAL"] }, balanceDue: { gt: 0 } },
      orderBy: [{ balanceDue: "desc" }, { id: "asc" }],
      take: 5,
      select: { id: true, invoiceNumber: true, balanceDue: true },
    });
    return actionOk(
      rows.map((r) => ({ id: r.id, invoiceNumber: r.invoiceNumber, amount: Number(r.balanceDue) })),
    );
  } catch (error) {
    return handleActionError<BalanceAlert[]>(error);
  }
}
