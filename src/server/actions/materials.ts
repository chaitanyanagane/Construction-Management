"use server";
import { ServiceError } from "../services/types";
import { reviseRate } from "../services/rateService";
import { effectiveAt } from "@/lib/formatting/rates";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { materialSchema } from "@/lib/validation/schemas";
import { logAuditEvent } from "@/lib/audit";
import { decimalToNumber } from "@/server/services/types";
import { actionErr, actionOk, handleActionError, type ActionResult } from "./actionResult";

export interface MaterialDTO {
  id: string;
  name: string;
  code: string;
  unit: string;
  description: string | null;
  imageUrl: string | null;
  defaultTaxRate: number;
  currentRate: number;
  effectiveFrom: string | null;
  isActive: boolean;
}

/**
 * Lists all materials for the authenticated user's organization with current selling rate.
 */
export async function listMaterialsAction(search?: string): Promise<ActionResult<MaterialDTO[]>> {
  try {
    const session = await requirePermission("materials:read");
    const q = search?.trim();

    const rows = await prisma.material.findMany({
      where: {
        organizationId: session.organizationId,
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { code: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        rates: {
          where: effectiveAt(new Date()),
          orderBy: { effectiveFrom: "desc" },
          take: 1,
        },
      },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });

    const data: MaterialDTO[] = rows.map((m) => ({
      id: m.id,
      name: m.name,
      code: m.code,
      unit: m.unit,
      description: m.description,
      imageUrl: m.imageUrl,
      defaultTaxRate: decimalToNumber(m.defaultTaxRate),
      currentRate: m.rates[0] ? decimalToNumber(m.rates[0].rate) : 0,
      effectiveFrom: m.rates[0] ? m.rates[0].effectiveFrom.toISOString() : null,
      isActive: m.isActive,
    }));

    return actionOk(data);
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Creates a catalog material and opens its initial active rate.
 */
export async function createMaterialAction(input: unknown): Promise<ActionResult<MaterialDTO>> {
  try {
    const session = await requirePermission("materials:create");
    const parsed = materialSchema.safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid material input.");
    }

    const { name, code, unit, description, defaultTaxRate, initialRate } = parsed.data;

    const existing = await prisma.material.findUnique({
      where: {
        organizationId_code: {
          organizationId: session.organizationId,
          code: code.toUpperCase(),
        },
      },
    });
    if (existing) {
      return actionErr(`Material code "${code.toUpperCase()}" already exists.`);
    }

    const created = await prisma.$transaction(async (tx) => {
      const mat = await tx.material.create({
        data: {
          organizationId: session.organizationId,
          name,
          code: code.toUpperCase(),
          unit,
          description: description || null,
          defaultTaxRate,
          isActive: true,
        },
      });

      const rateRecord = await tx.materialRate.create({
        data: {
          organizationId: session.organizationId,
          materialId: mat.id,
          rate: initialRate,
          effectiveFrom: new Date(),
          effectiveTo: null,
          createdBy: session.id,
        },
      });

      return { mat, rateRecord };
    });

    await logAuditEvent({
      organizationId: session.organizationId,
      userId: session.id,
      action: "MATERIAL_CREATED",
      entityType: "Material",
      entityId: created.mat.id,
      metadata: { code: created.mat.code, name: created.mat.name },
    });

    revalidatePath("/materials");
    revalidatePath("/rates");
    revalidatePath("/dashboard");

    return actionOk({
      id: created.mat.id,
      name: created.mat.name,
      code: created.mat.code,
      unit: created.mat.unit,
      description: created.mat.description,
      imageUrl: created.mat.imageUrl,
      defaultTaxRate: decimalToNumber(created.mat.defaultTaxRate),
      currentRate: decimalToNumber(created.rateRecord.rate),
      effectiveFrom: created.rateRecord.effectiveFrom.toISOString(),
      isActive: created.mat.isActive,
    });
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Updates material details within the caller's organization.
 */
export async function updateMaterialAction(
  materialId: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requirePermission("materials:update");
    const parsed = materialSchema.partial({ initialRate: true }).safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid material input.");
    }

    const existing = await prisma.material.findFirst({
      where: { id: materialId, organizationId: session.organizationId },
    });
    if (!existing) {
      return actionErr("Material not found.");
    }

    await prisma.$transaction(
      async (tx) => {
        if (existing.unit !== parsed.data.unit) {
          const used = await tx.material.count({
            where: {
              id: existing.id,
              OR: [{ trips: { some: {} } }, { invoiceItems: { some: {} } }, { movements: { some: {} } }],
            },
          });
          if (used)
            throw new ServiceError("VALIDATION", "Cannot change the unit of a material with activity.");
        }
        if (parsed.data.initialRate)
          await reviseRate(
            tx,
            { ...session, userId: session.id },
            { materialId, rate: parsed.data.initialRate, effectiveFrom: new Date() },
          );
        await tx.material.update({
          where: { id: existing.id },
          data: {
            name: parsed.data.name,
            code: parsed.data.code.toUpperCase(),
            unit: parsed.data.unit,
            description: parsed.data.description ?? existing.description,
            defaultTaxRate: parsed.data.defaultTaxRate,
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    await logAuditEvent({
      organizationId: session.organizationId,
      userId: session.id,
      action: "MATERIAL_UPDATED",
      entityType: "Material",
      entityId: existing.id,
      metadata: { code: parsed.data.code.toUpperCase() },
    });

    revalidatePath("/materials");
    revalidatePath("/rates");
    revalidatePath("/dashboard");
    return actionOk({ id: existing.id });
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Toggles material active status without deleting historical invoice links.
 */
export async function toggleMaterialActiveAction(
  materialId: string,
): Promise<ActionResult<{ id: string; isActive: boolean }>> {
  try {
    const session = await requirePermission("materials:update");
    const existing = await prisma.material.findFirst({
      where: { id: materialId, organizationId: session.organizationId },
    });
    if (!existing) {
      return actionErr("Material not found.");
    }

    const updated = await prisma.material.update({
      where: { id: existing.id },
      data: { isActive: !existing.isActive },
    });

    await logAuditEvent({
      organizationId: session.organizationId,
      userId: session.id,
      action: updated.isActive ? "MATERIAL_ACTIVATED" : "MATERIAL_DEACTIVATED",
      entityType: "Material",
      entityId: updated.id,
    });

    revalidatePath("/materials");
    revalidatePath("/rates");
    revalidatePath("/dashboard");
    return actionOk({ id: updated.id, isActive: updated.isActive });
  } catch (error) {
    return handleActionError(error);
  }
}
