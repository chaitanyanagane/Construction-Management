import type { DieselEntryType, PrismaClient } from "@prisma/client";
import { assertPermission } from "@/lib/permissions";
import { roundCurrency } from "@/lib/tax/engine";
import { decimalToNumber, ServiceError, type ServiceActor } from "./types";

export interface DieselEntryLike {
  entryType: DieselEntryType;
  litres: number;
  totalCost: number;
}

export interface DieselSummaryMetrics {
  purchasedLitres: number;
  purchaseSpend: number;
  consumedLitres: number;
  consumedExpense: number;
  vehicleConsumedLitres: number;
  plantConsumedLitres: number;
  netTankStockLitres: number;
}

/**
 * Aggregates diesel metrics without double-counting:
 * - FUEL_PURCHASE increases bulk tank stock & purchase spend
 * - FUEL_ISSUED_VEHICLE + FUEL_ISSUED_PLANT represent operational fuel consumption
 */
export function summarizeDieselEntries(entries: DieselEntryLike[]): DieselSummaryMetrics {
  let purchasedLitres = 0;
  let purchaseSpend = 0;
  let vehicleConsumedLitres = 0;
  let plantConsumedLitres = 0;
  let consumedExpense = 0;

  for (const entry of entries) {
    if (entry.entryType === "FUEL_PURCHASE") {
      purchasedLitres += entry.litres;
      purchaseSpend += entry.totalCost;
    } else if (entry.entryType === "FUEL_ISSUED_VEHICLE") {
      vehicleConsumedLitres += entry.litres;
      consumedExpense += entry.totalCost;
    } else if (entry.entryType === "FUEL_ISSUED_PLANT") {
      plantConsumedLitres += entry.litres;
      consumedExpense += entry.totalCost;
    }
  }

  const consumedLitres = roundCurrency(vehicleConsumedLitres + plantConsumedLitres);

  return {
    purchasedLitres: roundCurrency(purchasedLitres),
    purchaseSpend: roundCurrency(purchaseSpend),
    consumedLitres,
    consumedExpense: roundCurrency(consumedExpense),
    vehicleConsumedLitres: roundCurrency(vehicleConsumedLitres),
    plantConsumedLitres: roundCurrency(plantConsumedLitres),
    netTankStockLitres: roundCurrency(purchasedLitres - consumedLitres),
  };
}

export interface RecordDieselEntryInput {
  vehicleId?: string | null;
  date: Date;
  litres: number;
  ratePerLitre: number;
  entryType: DieselEntryType;
  odometer?: number | null;
  notes?: string;
}

/**
 * Records a diesel purchase or fuel issuance with server-computed totalCost and audit log.
 */
export async function recordDieselEntryTransactional(
  db: PrismaClient,
  actor: ServiceActor,
  input: RecordDieselEntryInput,
): Promise<{ id: string; totalCost: number }> {
  assertPermission(actor.role, "diesel:create");

  if (input.litres <= 0 || input.ratePerLitre <= 0) {
    throw new ServiceError("VALIDATION", "Litres and rate per litre must be positive.");
  }

  const computedTotalCost = roundCurrency(input.litres * input.ratePerLitre);

  return db.$transaction(async (tx) => {
    if (input.vehicleId) {
      const vehicle = await tx.vehicle.findFirst({
        where: {
          id: input.vehicleId,
          isActive: true,
          organizationId: actor.organizationId,
        },
      });
      if (!vehicle) {
        throw new ServiceError("NOT_FOUND", "Vehicle not found in your organization.");
      }
    }

    const created = await tx.dieselEntry.create({
      data: {
        organizationId: actor.organizationId,
        vehicleId: input.vehicleId || null,
        date: input.date,
        litres: roundCurrency(input.litres),
        ratePerLitre: roundCurrency(input.ratePerLitre),
        totalCost: computedTotalCost,
        entryType: input.entryType,
        odometer: input.odometer ?? null,
        notes: input.notes?.trim() || null,
        createdBy: actor.userId,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: actor.organizationId,
        userId: actor.userId,
        action: "DIESEL_LOGGED",
        entityType: "DieselEntry",
        entityId: created.id,
        metadata: JSON.stringify({
          entryType: input.entryType,
          litres: input.litres,
          totalCost: computedTotalCost,
          vehicleId: input.vehicleId ?? null,
        }),
      },
    });

    return {
      id: created.id,
      totalCost: decimalToNumber(created.totalCost),
    };
  });
}
