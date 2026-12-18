"use server";
import { pageWindow } from "@/lib/ledger";
import type { Prisma } from "@prisma/client";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { dieselEntrySchema } from "@/lib/validation/schemas";
import {
  recordDieselEntryTransactional,
  summarizeDieselEntries,
  type DieselSummaryMetrics,
} from "@/server/services/dieselService";
import { decimalToNumber } from "@/server/services/types";
import { actionErr, actionOk, handleActionError, type ActionResult } from "./actionResult";

export interface DieselEntryDTO {
  id: string;
  vehicleId: string | null;
  vehicleRegistration: string | null;
  date: string;
  litres: number;
  ratePerLitre: number;
  totalCost: number;
  entryType: "FUEL_PURCHASE" | "FUEL_ISSUED_VEHICLE" | "FUEL_ISSUED_PLANT";
  odometer: number | null;
  notes: string | null;
}

export interface DieselOverviewDTO {
  total: number;
  entries: DieselEntryDTO[];
  summary: DieselSummaryMetrics;
}

/**
 * Lists recent diesel entries and computes stock vs consumption without double-counting.
 */
export async function listDieselAction(filters?: {
  page?: number;
  fromDate?: string;
  toDate?: string;
}): Promise<ActionResult<DieselOverviewDTO>> {
  try {
    const session = await requirePermission("diesel:read");

    const where: Prisma.DieselEntryWhereInput = {
      organizationId: session.organizationId,
      ...(filters?.fromDate || filters?.toDate
        ? {
            date: {
              ...(filters.fromDate ? { gte: new Date(filters.fromDate) } : {}),
              ...(filters.toDate ? { lte: new Date(filters.toDate) } : {}),
            },
          }
        : {}),
    };
    const total = await prisma.dieselEntry.count({ where });
    const rows = await prisma.dieselEntry.findMany({
      where,
      ...pageWindow(filters?.page),
      include: {
        vehicle: { select: { registrationNumber: true } },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    });

    const entries: DieselEntryDTO[] = rows.map((d) => ({
      id: d.id,
      vehicleId: d.vehicleId,
      vehicleRegistration: d.vehicle?.registrationNumber ?? null,
      date: d.date.toISOString(),
      litres: decimalToNumber(d.litres),
      ratePerLitre: decimalToNumber(d.ratePerLitre),
      totalCost: decimalToNumber(d.totalCost),
      entryType: d.entryType,
      odometer: d.odometer,
      notes: d.notes,
    }));

    const totals = await prisma.dieselEntry.groupBy({
      by: ["entryType"],
      where,
      _sum: { litres: true, totalCost: true },
    });
    return actionOk({
      entries,
      total,
      summary: summarizeDieselEntries(
        totals.map((row) => ({
          entryType: row.entryType,
          litres: decimalToNumber(row._sum.litres),
          totalCost: decimalToNumber(row._sum.totalCost),
        })),
      ),
    });
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Records a diesel purchase or fuel issue event using server-side calculation.
 */
export async function recordDieselEntryAction(
  input: unknown,
): Promise<ActionResult<{ id: string; totalCost: number }>> {
  try {
    const session = await requirePermission("diesel:create");
    const parsed = dieselEntrySchema.safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid diesel entry.");
    }

    const entryDate = parsed.data.date ? new Date(parsed.data.date) : new Date();

    const result = await recordDieselEntryTransactional(
      prisma,
      {
        userId: session.id,
        organizationId: session.organizationId,
        role: session.role,
      },
      {
        vehicleId: parsed.data.vehicleId || null,
        date: entryDate,
        litres: parsed.data.litres,
        ratePerLitre: parsed.data.ratePerLitre,
        entryType: parsed.data.entryType,
        odometer: parsed.data.odometer ?? null,
        notes: parsed.data.notes,
      },
    );

    revalidatePath("/diesel");
    revalidatePath("/reports/daily-diesel");
    revalidatePath("/reports/monthly-diesel");
    revalidatePath("/vehicles");
    revalidatePath("/dashboard");

    return actionOk(result);
  } catch (error) {
    return handleActionError(error);
  }
}
