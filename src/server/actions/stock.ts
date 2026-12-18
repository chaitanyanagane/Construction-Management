"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";

const movement = z.object({
  id: z.string().uuid(),
  materialId: z.string().uuid(),
  day: z.string().date(),
  kind: z.enum(["Opening", "Production", "Adjustment"]),
  quantity: z
    .string()
    .regex(/^-?\d{1,9}(\.\d{1,3})?$/)
    .transform(Number),
  note: z.string().trim().max(200),
});

/** Append a signed stock movement and audit it atomically. */
export async function recordStock(_: unknown, form: FormData) {
  const session = await requirePermission("materials:update");
  const { organizationId, id: userId } = session;
  const parsed = movement.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { error: "Check the material, date and quantity (up to three decimal places)." };
  const { kind, quantity, materialId, day, note } = parsed.data;
  if (day > getDayBoundsInTimezone(session.timezone).dateLabel)
    return { error: "Select today or an earlier date." };
  if (kind === "Adjustment" && (!note || !quantity))
    return { error: "Enter a non-zero adjustment and a reason." };
  if (kind !== "Adjustment" && (quantity < 0 || (!quantity && kind === "Production")))
    return { error: "Use positive production and non-negative opening stock." };
  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.material.findFirstOrThrow({ where: { id: materialId, organizationId, isActive: true } });
        const entry = await tx.stockMovement.create({ data: { ...parsed.data, createdBy: userId } });
        await tx.auditLog.create({
          data: {
            organizationId,
            userId,
            action: "STOCK_RECORDED",
            entityType: "StockMovement",
            entityId: entry.id,
            metadata: JSON.stringify({ materialId, day, kind, quantity, note }),
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  } catch (e) {
    if ((e as { code?: string }).code === "P2002")
      return { error: "Entry or opening balance already exists. Check history before adjusting." };
    return { error: "Could not save. Refresh and check the active material." };
  }
  revalidatePath("/production");
  return { message: "Stock recorded." };
}
