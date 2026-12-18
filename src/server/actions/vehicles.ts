"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { vehicleSchema } from "@/lib/validation/schemas";
import { logAuditEvent } from "@/lib/audit";
import { decimalToNumber } from "@/server/services/types";
import { actionErr, actionOk, handleActionError, type ActionResult } from "./actionResult";

export interface VehicleDTO {
  id: string;
  registrationNumber: string;
  vehicleType: string;
  ownerOrDriver: string;
  isActive: boolean;
  totalFuelLitres: number;
  totalFuelCost: number;
}

/**
 * Lists vehicles and cumulative fuel issuance totals for the organization.
 */
export async function listVehiclesAction(): Promise<ActionResult<VehicleDTO[]>> {
  try {
    const session = await requirePermission("vehicles:read");

    const rows = await prisma.vehicle.findMany({
      where: { organizationId: session.organizationId },
      include: {
        dieselEntries: {
          where: { entryType: "FUEL_ISSUED_VEHICLE" },
          select: { litres: true, totalCost: true },
        },
      },
      orderBy: [{ isActive: "desc" }, { registrationNumber: "asc" }],
    });

    return actionOk(
      rows.map((v) => ({
        id: v.id,
        registrationNumber: v.registrationNumber,
        vehicleType: v.vehicleType,
        ownerOrDriver: v.ownerOrDriver,
        isActive: v.isActive,
        totalFuelLitres: v.dieselEntries.reduce((sum, d) => sum + decimalToNumber(d.litres), 0),
        totalFuelCost: v.dieselEntries.reduce((sum, d) => sum + decimalToNumber(d.totalCost), 0),
      })),
    );
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Registers a plant or tipper vehicle inside the organization.
 */
export async function createVehicleAction(input: unknown): Promise<ActionResult<VehicleDTO>> {
  try {
    const session = await requirePermission("vehicles:create");
    const parsed = vehicleSchema.safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid vehicle input.");
    }

    const reg = parsed.data.registrationNumber.trim().toUpperCase();
    const existing = await prisma.vehicle.findUnique({
      where: {
        organizationId_registrationNumber: {
          organizationId: session.organizationId,
          registrationNumber: reg,
        },
      },
    });
    if (existing) {
      return actionErr(`Vehicle ${reg} is already registered.`);
    }

    const created = await prisma.vehicle.create({
      data: {
        organizationId: session.organizationId,
        registrationNumber: reg,
        vehicleType: parsed.data.vehicleType,
        ownerOrDriver: parsed.data.ownerOrDriver,
        isActive: true,
      },
    });

    await logAuditEvent({
      organizationId: session.organizationId,
      userId: session.id,
      action: "VEHICLE_CREATED",
      entityType: "Vehicle",
      entityId: created.id,
      metadata: { registrationNumber: reg },
    });

    revalidatePath("/vehicles");
    revalidatePath("/diesel");
    return actionOk({
      id: created.id,
      registrationNumber: created.registrationNumber,
      vehicleType: created.vehicleType,
      ownerOrDriver: created.ownerOrDriver,
      isActive: created.isActive,
      totalFuelLitres: 0,
      totalFuelCost: 0,
    });
  } catch (error) {
    return handleActionError(error);
  }
}

/** Preserve dispatch and diesel references when removing a fleet record. */
export async function changeVehicle(
  id: string,
  input: unknown,
): Promise<
  ActionResult<Pick<VehicleDTO, "registrationNumber" | "vehicleType" | "ownerOrDriver" | "isActive">>
> {
  try {
    const { organizationId, id: userId } = await requirePermission("vehicles:update");
    const parsed = vehicleSchema.safeParse(input);
    if (!parsed.success && input !== "remove" && input !== "restore")
      return actionErr(parsed.error.issues[0].message);
    const data = parsed.success ? parsed.data : { isActive: input === "restore" };
    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.vehicle.update({
        where: { id, organizationId },
        data,
        select: { registrationNumber: true, vehicleType: true, ownerOrDriver: true, isActive: true },
      });
      await tx.auditLog.create({
        data: {
          organizationId,
          userId,
          entityType: "Vehicle",
          entityId: id,
          action: parsed.success ? "VEHICLE_UPDATED" : row.isActive ? "VEHICLE_RESTORED" : "VEHICLE_REMOVED",
          metadata: JSON.stringify(data),
        },
      });
      return row;
    });
    for (const path of ["/vehicles", "/diesel", "/dispatch"]) revalidatePath(path);
    return actionOk(updated);
  } catch (e) {
    if ((e as { code?: string })?.code === "P2002")
      return actionErr("This registration already exists. Check removed vehicles too.");
    return handleActionError(e);
  }
}
