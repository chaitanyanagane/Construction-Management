import { prisma } from "@/lib/db/client";
import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import { roundCurrency } from "@/lib/tax/engine";
import { summarizeDieselEntries } from "./dieselService";

/** Build a local calendar series including quiet days, plus today's operating expenses and tank balance. */
export async function dashboardActivity(organizationId: string, zone: string, canReadDiesel: boolean, now: Date) {
  const { start, end } = getDayBoundsInTimezone(zone, now);
  const days = Array.from({ length: 30 }, (_, i) => ({
    date: getDayBoundsInTimezone(zone, new Date(end.getTime() - (29 - i) * 86400000)).dateLabel,
    sales: 0,
    receipts: 0,
    count: 0,
  }));
  const index = new Map(days.map((d) => [d.date, d]));
  const range = { gte: new Date(start.getTime() - 29 * 86400000), lte: end };
  const [sales, receipts, expenses, fuel] = await Promise.all([
    prisma.invoice.findMany({
      where: { organizationId, status: { notIn: ["DRAFT", "CANCELLED"] }, invoiceDate: range },
      select: { invoiceDate: true, total: true },
    }),
    prisma.payment.findMany({
      where: {
        organizationId,
        isReversed: false,
        paidAt: range,
        invoice: { status: { notIn: ["DRAFT", "CANCELLED"] } },
      },
      select: { paidAt: true, amount: true },
    }),
    prisma.expense.aggregate({
      where: { organizationId, date: { gte: start, lte: end } },
      _sum: { amount: true },
    }),
    canReadDiesel
      ? prisma.dieselEntry.groupBy({
          by: ["entryType"],
          where: { organizationId, date: { lte: end } },
          _sum: { litres: true },
        })
      : [],
  ]);
  for (const row of sales) {
    const day = index.get(getDayBoundsInTimezone(zone, row.invoiceDate).dateLabel);
    if (day) {
      day.sales = roundCurrency(day.sales + Number(row.total));
      day.count++;
    }
  }
  for (const row of receipts) {
    const day = index.get(getDayBoundsInTimezone(zone, row.paidAt).dateLabel);
    if (day) day.receipts = roundCurrency(day.receipts + Number(row.amount));
  }
  const tank = summarizeDieselEntries(
    fuel.map((f) => ({ entryType: f.entryType, litres: Number(f._sum.litres), totalCost: 0 })),
  );
  return { days, expenses: Number(expenses._sum.amount), stock: tank.netTankStockLitres };
}
