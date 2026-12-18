"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import { rateUpdateSchema } from "@/lib/validation/schemas";
import { updateMaterialRate } from "@/server/services/rateService";
import { decimalToNumber } from "@/server/services/types";
import { actionErr, actionOk, handleActionError, type ActionResult } from "./actionResult";

export interface RateHistoryEntryDTO {
  id: string;
  materialId: string;
  materialName: string;
  materialCode: string;
  unit: string;
  rate: number;
  effectiveFrom: string;
  effectiveTo: string | null;
}

export interface RatesOverviewDTO {
  activeRates: RateHistoryEntryDTO[];
  history: RateHistoryEntryDTO[];
}

/**
 * Loads current active material rates and complete rate revision history.
 */
export async function listRatesOverviewAction(): Promise<ActionResult<RatesOverviewDTO>> {
  try {
    const session = await requirePermission("rates:read");

    const rates = await prisma.materialRate.findMany({
      where: { organizationId: session.organizationId },
      include: {
        material: {
          select: { id: true, name: true, code: true, unit: true, isActive: true },
        },
      },
      orderBy: [{ effectiveFrom: "desc" }],
    });

    const mapped: RateHistoryEntryDTO[] = rates.map((r) => ({
      id: r.id,
      materialId: r.materialId,
      materialName: r.material.name,
      materialCode: r.material.code,
      unit: r.material.unit,
      rate: decimalToNumber(r.rate),
      effectiveFrom: r.effectiveFrom.toISOString(),
      effectiveTo: r.effectiveTo ? r.effectiveTo.toISOString() : null,
    }));

    return actionOk({
      activeRates: mapped.filter(
        (r, index) =>
          rates[index].material.isActive &&
          Date.parse(r.effectiveFrom) <= Date.now() &&
          (!r.effectiveTo || Date.parse(r.effectiveTo) > Date.now()),
      ),
      history: mapped,
    });
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Updates a material rate with non-overlapping effective dates via rateService.
 */
export async function updateRateAction(input: unknown): Promise<ActionResult<{ id: string; rate: number }>> {
  try {
    const session = await requirePermission("rates:update");
    const parsed = rateUpdateSchema.safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid rate input.");
    }

    const effectiveDate = parsed.data.effectiveFrom
      ? getDayBoundsInTimezone(session.timezone, new Date(parsed.data.effectiveFrom)).start
      : new Date();

    const result = await updateMaterialRate(
      prisma,
      {
        userId: session.id,
        organizationId: session.organizationId,
        role: session.role,
      },
      {
        materialId: parsed.data.materialId,
        rate: parsed.data.newRate,
        effectiveFrom: effectiveDate,
      },
    );

    revalidatePath("/rates");
    revalidatePath("/materials");
    revalidatePath("/dashboard");
    revalidatePath("/invoices/new");

    return actionOk({ id: result.id, rate: result.rate });
  } catch (error) {
    return handleActionError(error);
  }
}
