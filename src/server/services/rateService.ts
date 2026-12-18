import type { Prisma, PrismaClient } from "@prisma/client";
import { assertPermission } from "@/lib/permissions";
import { decimalToNumber, ServiceError, type ServiceActor } from "./types";

export interface UpdateMaterialRateInput {
  materialId: string;
  rate: number;
  effectiveFrom: Date;
}

export interface RateUpdateResult {
  id: string;
  materialId: string;
  rate: number;
  effectiveFrom: string;
  effectiveTo: string | null;
}

/**
 * Updates a material's active selling rate inside a single transaction,
 * automatically closing open prior rate periods and preventing overlaps.
 * Never mutates previously issued invoices.
 */
export async function updateMaterialRate(
  db: PrismaClient,
  actor: ServiceActor,
  input: UpdateMaterialRateInput,
): Promise<RateUpdateResult> {
  assertPermission(actor.role, "rates:update");

  if (!Number.isFinite(input.rate) || input.rate <= 0) {
    throw new ServiceError("VALIDATION", "Rate must be a positive number.");
  }

  return db.$transaction((tx) => reviseRate(tx, actor, input));
}

/** Share the revision transaction with catalog edits and imports. */
export async function reviseRate(
  tx: Prisma.TransactionClient,
  actor: ServiceActor,
  input: UpdateMaterialRateInput,
) {
  assertPermission(actor.role, "rates:update");
  const material = await tx.material.findFirst({
    where: {
      id: input.materialId,
      organizationId: actor.organizationId,
    },
  });

  if (!material) {
    throw new ServiceError("NOT_FOUND", "Material not found in your organization.");
  }

  const existingRates = await tx.materialRate.findMany({
    where: {
      organizationId: actor.organizationId,
      materialId: material.id,
    },
    orderBy: { effectiveFrom: "desc" },
  });

  for (const prior of existingRates) {
    if (prior.effectiveTo === null) {
      if (input.effectiveFrom.getTime() <= prior.effectiveFrom.getTime()) {
        throw new ServiceError(
          "CONFLICT",
          `New effective date must be after the current active rate start date (${prior.effectiveFrom.toISOString().slice(0, 10)}).`,
        );
      }
      await tx.materialRate.update({
        where: { id: prior.id },
        data: { effectiveTo: input.effectiveFrom },
      });
    } else {
      const overlapsClosed =
        input.effectiveFrom.getTime() >= prior.effectiveFrom.getTime() &&
        input.effectiveFrom.getTime() < prior.effectiveTo.getTime();
      if (overlapsClosed) {
        throw new ServiceError("CONFLICT", "Effective date overlaps with a historical rate period.");
      }
    }
  }

  const created = await tx.materialRate.create({
    data: {
      organizationId: actor.organizationId,
      materialId: material.id,
      rate: input.rate,
      effectiveFrom: input.effectiveFrom,
      effectiveTo: null,
      createdBy: actor.userId,
    },
  });

  await tx.auditLog.create({
    data: {
      organizationId: actor.organizationId,
      userId: actor.userId,
      action: "RATE_UPDATED",
      entityType: "MaterialRate",
      entityId: created.id,
      metadata: JSON.stringify({
        materialId: material.id,
        materialCode: material.code,
        newRate: input.rate,
        effectiveFrom: input.effectiveFrom.toISOString(),
      }),
    },
  });

  return {
    id: created.id,
    materialId: created.materialId,
    rate: decimalToNumber(created.rate),
    effectiveFrom: created.effectiveFrom.toISOString(),
    effectiveTo: created.effectiveTo ? created.effectiveTo.toISOString() : null,
  };
}
