import { prisma } from "@/lib/db/client";
import { remainingStock } from "@/lib/stock";
import { pageWindow } from "@/lib/ledger";

/** A single snapshot prevents a billing transaction counting one load twice. */
export async function stockRegister(organizationId: string, page: number) {
  const scope = { material: { organizationId } };
  const [materials, entries, sales, trips, history, count] = await prisma.$transaction(
    [
      prisma.material.findMany({
        where: { organizationId },
        select: { id: true, name: true, unit: true, isActive: true },
        orderBy: { name: "asc" },
      }),
      prisma.stockMovement.groupBy({
        orderBy: { materialId: "asc" },
        by: ["materialId", "kind"],
        where: scope,
        _sum: { quantity: true },
      }),
      prisma.invoiceItem.groupBy({
        orderBy: { materialId: "asc" },
        by: ["materialId", "unit"],
        where: {
          invoice: { organizationId, status: { notIn: ["DRAFT", "CANCELLED"] } },
          materialId: { not: null },
        },
        _sum: { quantity: true },
      }),
      prisma.dispatchTrip.groupBy({
        orderBy: { materialId: "asc" },
        by: ["materialId", "unit"],
        where: { organizationId, status: { in: ["Dispatched", "Delivered"] }, invoiceId: null },
        _sum: { quantity: true },
      }),
      prisma.stockMovement.findMany({
        where: scope,
        include: { material: { select: { name: true, unit: true } } },
        orderBy: [{ day: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        ...pageWindow(page),
      }),
      prisma.stockMovement.count({ where: scope }),
    ],
    { isolationLevel: "RepeatableRead" },
  );
  const rows = materials.flatMap((m) => {
    const amounts = entries.filter((e) => e.materialId === m.id);
    const billed = sales.filter((e) => e.materialId === m.id);
    const pending = trips.filter((e) => e.materialId === m.id);
    if (!m.isActive && !amounts.length && !billed.length && !pending.length) return [];
    const units = new Set([m.unit, ...billed.map((b) => b.unit), ...pending.map((t) => t.unit)]);
    return Array.from(units, (unit) => {
      const total = (kind: string) =>
        unit === m.unit ? Number(amounts.find((e) => e.kind === kind)?._sum?.quantity ?? 0) : 0;
      const totals = {
        opening: total("Opening"),
        production: total("Production"),
        adjustment: total("Adjustment"),
        sold: Number(billed.find((e) => e.unit === unit)?._sum?.quantity ?? 0),
        unbilled: Number(pending.find((e) => e.unit === unit)?._sum?.quantity ?? 0),
      };
      return { ...m, unit, ...totals, remaining: remainingStock(totals) };
    });
  });
  return { materials, rows, history, count };
}
