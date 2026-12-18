import { prisma } from "@/lib/db/client";
import { summarizeDieselEntries } from "./dieselService";
import { roundCurrency } from "@/lib/tax/engine";
import { reconcile } from "@/lib/reconciliation";

type Window = { organizationId: string; start: Date; end: Date };

/** Show payments and reversals on the days cash actually moved. */
export async function cashBook({ organizationId, start, end }: Window) {
  const range = { gte: start, lte: end };
  const [sales, receipts, reversals, expenses] = await prisma.$transaction([
    prisma.invoice.aggregate({
      where: { organizationId, invoiceDate: range, status: { notIn: ["CANCELLED", "DRAFT"] } },
      _sum: { total: true },
      _count: true,
    }),
    prisma.payment.groupBy({
      by: ["method"],
      orderBy: { method: "asc" },
      where: { organizationId, paidAt: range },
      _sum: { amount: true },
    }),
    prisma.payment.groupBy({
      by: ["method"],
      orderBy: { method: "asc" },
      where: { organizationId, reversedAt: range, isReversed: true },
      _sum: { amount: true },
    }),
    prisma.expense.groupBy({
      by: ["paymentMethod"],
      orderBy: { paymentMethod: "asc" },
      where: { organizationId, date: range },
      _sum: { amount: true },
    }),
  ]);
  const methods = ["CASH", "UPI", "BANK_TRANSFER", "CHEQUE"].map((method) => {
    const received = Number(receipts.find((r) => r.method === method)?._sum?.amount ?? 0);
    const reversed = Number(reversals.find((r) => r.method === method)?._sum?.amount ?? 0);
    const spent = Number(expenses.find((r) => r.paymentMethod === method)?._sum?.amount ?? 0);
    return { method, received, reversed, spent, net: reconcile(0, received, reversed + spent, null).movement };
  });
  return {
    methods,
    sales: Number(sales._sum.total),
    count: sales._count,
    net: roundCurrency(methods.reduce((n, m) => n + m.net, 0)),
  };
}

/** Carry forward all recorded purchases less all issues before the selected day. */
export async function tankBook({ organizationId, start, end }: Window) {
  const group = (date: { lt?: Date; gte?: Date; lte?: Date }) =>
    prisma.dieselEntry.groupBy({
      by: ["entryType"],
      where: { organizationId, date },
      _sum: { litres: true, totalCost: true },
    });
  const [prior, current] = await prisma.$transaction([group({ lt: start }), group({ gte: start, lte: end })]);
  const summarize = (rows: typeof prior) =>
    summarizeDieselEntries(
      rows.map((r) => ({
        entryType: r.entryType,
        litres: Number(r._sum.litres),
        totalCost: Number(r._sum.totalCost),
      })),
    );
  return { opening: summarize(prior).netTankStockLitres, ...summarize(current) };
}
