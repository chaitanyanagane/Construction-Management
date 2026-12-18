"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import { handleActionError } from "./actionResult";
import { redirect } from "next/navigation";

const amount = z
  .string()
  .regex(/^\d{1,8}(\.\d{1,2})?$/, "Enter a valid amount with up to two decimal places.")
  .transform(Number);
const positive = amount.refine((v) => v > 0, "Enter a positive amount.");
const day = z.string().date();
const uuid = z.string().uuid();
const text = z.string().trim().min(1).max(180);

/** Keep errors safe for inline forms, including validation failures. */
function failure(error: unknown) {
  if (error instanceof z.ZodError) return { error: error.issues[0].message };
  const result = handleActionError(error);
  return { error: result.ok ? "Unable to save" : result.error };
}

/** Save a dated agreement or explicitly return a customer to catalog pricing. */
export async function savePrice(_: unknown, form: FormData) {
  try {
    const { organizationId, id: userId } = await requirePermission("rates:update");
    const input = z
      .object({
        customerId: uuid,
        materialId: uuid,
        day,
        rate: z.union([z.literal("").transform(() => null), positive]),
      })
      .parse(Object.fromEntries(form));
    const { customerId, materialId } = input;
    const [customer, material] = await Promise.all([
      prisma.customer.findFirst({ where: { organizationId, id: customerId, isActive: true } }),
      prisma.material.findFirst({ where: { organizationId, id: materialId, isActive: true } }),
    ]);
    if (!customer || !material) return { error: "Select an active customer and material." };
    const key = { organizationId, customerId, materialId, day: input.day };
    await prisma.$transaction(async (tx) => {
      const row = await tx.contractPrice.upsert({
        where: { organizationId_customerId_materialId_day: key },
        create: { ...key, rate: input.rate, createdBy: userId },
        update: { rate: input.rate, createdBy: userId },
      });
      await tx.auditLog.create({
        data: {
          organizationId,
          userId,
          action: "CUSTOMER_PRICE_SET",
          entityType: "Customer",
          entityId: customerId,
          metadata: JSON.stringify(row),
        },
      });
    });
    revalidatePath("/customers/" + customerId);
    revalidatePath("/invoices/new");
    return { message: "Price schedule saved." };
  } catch (error) {
    return failure(error);
  }
}

/** Append physical observations without changing the accounting or fuel ledgers. */
export async function saveCount(_: unknown, form: FormData) {
  try {
    const input = z
      .object({
        kind: z.enum(["cash", "tank"]),
        day,
        opening: amount.optional(),
        measured: amount,
        notes: z.string().trim().max(300),
      })
      .parse(Object.fromEntries(form));
    const cash = input.kind === "cash";
    const {
      organizationId,
      id: userId,
      timezone,
    } = await requirePermission(cash ? "reports:view_financial" : "diesel:create");
    if (input.day > getDayBoundsInTimezone(timezone).dateLabel)
      return { error: "Choose today or an earlier day." };
    if (cash && input.opening === undefined) return { error: "Opening cash is required." };
    await prisma.$transaction(async (tx) => {
      const row = await tx.dailyCount.create({ data: { ...input, organizationId, createdBy: userId } });
      await tx.auditLog.create({
        data: {
          organizationId,
          userId,
          action: "COUNT_RECORDED",
          entityType: "DailyCount",
          entityId: row.id,
          metadata: JSON.stringify(input),
        },
      });
    });
    revalidatePath(cash ? "/closing" : "/tank");
    return { message: "Count recorded." };
  } catch (error) {
    return failure(error);
  }
}

/** Issue a single-load challan using current organization-scoped master data. */
export async function dispatchLoad(_: unknown, form: FormData) {
  let id: string;
  try {
    const { organizationId, id: userId, timezone } = await requirePermission("dispatch:manage");
    const data = z
      .object({
        day,
        materialId: uuid,
        vehicleId: uuid,
        vehicleSource: z.enum(["Self", "Customer"]),
        rate: z.union([z.literal("").transform(() => null), positive]).optional(),
        customerId: uuid,
        quantity: positive,
        destination: text,
        driver: text,
        key: uuid,
      })
      .parse(Object.fromEntries(form));
    if (data.day > getDayBoundsInTimezone(timezone).dateLabel)
      return { error: "Dispatch date cannot be in the future." };
    const { key, ...input } = data;
    const active = { organizationId, isActive: true };
    const [customer, material, vehicle] = await Promise.all([
      prisma.customer.findFirst({ where: { ...active, id: data.customerId } }),
      prisma.material.findFirst({ where: { ...active, id: data.materialId } }),
      prisma.vehicle.findFirst({ where: { ...active, id: data.vehicleId } }),
    ]);
    if (!customer || !material || !vehicle)
      return { error: "Select an active vehicle, customer and material." };
    id = await prisma.$transaction(async (tx) => {
      const existing = await tx.dispatchTrip.findFirst({ where: { organizationId, id: key } });
      if (existing) return existing.id;
      const row = await tx.dispatchTrip.create({
        data: {
          ...input,
          id: key,
          organizationId,
          createdBy: userId,
          customerName: customer.name,
          materialName: material.name,
          unit: material.unit,
          registration: vehicle.registrationNumber,
          number: "DC-" + data.day.replaceAll("-", "") + "-" + key.slice(0, 8).toUpperCase(),
        },
      });
      await tx.auditLog.create({
        data: {
          organizationId,
          userId,
          action: "DISPATCHED",
          entityType: "DispatchTrip",
          entityId: row.id,
          metadata: row.number,
        },
      });
      return row.id;
    });
  } catch (error) {
    return failure(error);
  }
  revalidatePath("/dispatch");
  redirect("/dispatch/" + id);
}

/** Finish a dispatch once, preserving its challan for later reference. */
export async function finishTrip(_: unknown, form: FormData) {
  try {
    const { organizationId, id: userId } = await requirePermission("dispatch:manage");
    const { id, status } = z
      .object({ id: uuid, status: z.enum(["Delivered", "Cancelled"]) })
      .parse(Object.fromEntries(form));
    const changed = await prisma.$transaction(async (tx) => {
      const result = await tx.dispatchTrip.updateMany({
        where: { id, organizationId, status: "Dispatched", invoiceId: null },
        data: { status, completedAt: new Date() },
      });
      if (result.count)
        await tx.auditLog.create({
          data: {
            organizationId,
            userId,
            action: status.toUpperCase(),
            entityType: "DispatchTrip",
            entityId: id,
          },
        });
      return result.count;
    });
    if (!changed) return { error: "Trip already updated. Reload this page." };
    revalidatePath("/dispatch");
    revalidatePath("/dispatch/" + id);
    return { message: status };
  } catch (error) {
    return failure(error);
  }
}
