"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { orgSettingsSchema } from "@/lib/validation/schemas";
import { logAuditEvent } from "@/lib/audit";
import { decimalToNumber } from "@/server/services/types";
import {
  actionErr,
  actionOk,
  handleActionError,
  type ActionResult,
} from "./actionResult";

export interface OrgSettingsDTO {
  id: string;
  name: string;
  logoUrl: string | null;
  address: string;
  phone: string;
  email: string;
  gstin: string;
  stateCode: string;
  currency: string;
  timezone: string;
  invoicePrefix: string;
  defaultDieselRate: number;
}

/**
 * Retrieves organization branding, GST, timezone, and billing settings.
 */
export async function getOrgSettingsAction(): Promise<
  ActionResult<OrgSettingsDTO>
> {
  try {
    const session = await requirePermission("org:read");
    const org = await prisma.organization.findUnique({
      where: { id: session.organizationId },
    });

    if (!org) {
      return actionErr("Organization profile not found.");
    }

    return actionOk({
      id: org.id,
      name: org.name,
      logoUrl: org.logoUrl,
      address: org.address,
      phone: org.phone,
      email: org.email,
      gstin: org.gstin,
      stateCode: org.stateCode,
      currency: org.currency,
      timezone: org.timezone,
      invoicePrefix: org.invoicePrefix,
      defaultDieselRate: decimalToNumber(org.defaultDieselRate),
    });
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Updates configurable organization identity, GST details, and invoice preferences.
 */
export async function updateOrgSettingsAction(
  input: unknown
): Promise<ActionResult<OrgSettingsDTO>> {
  try {
    const session = await requirePermission("org:update");
    const parsed = orgSettingsSchema.safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid settings input.");
    }

    const updated = await prisma.organization.update({
      where: { id: session.organizationId },
      data: {
        name: parsed.data.name,
        logoUrl: parsed.data.logoUrl ? parsed.data.logoUrl : null,
        address: parsed.data.address,
        phone: parsed.data.phone,
        email: parsed.data.email,
        gstin: parsed.data.gstin.toUpperCase(),
        stateCode: parsed.data.stateCode,
        timezone: parsed.data.timezone,
        currency: parsed.data.currency.toUpperCase(),
        invoicePrefix: parsed.data.invoicePrefix.toUpperCase(),
        defaultDieselRate: parsed.data.defaultDieselRate,
      },
    });

    await logAuditEvent({
      organizationId: session.organizationId,
      userId: session.id,
      action: "SETTINGS_UPDATED",
      entityType: "Organization",
      entityId: updated.id,
      metadata: {
        name: updated.name,
        gstin: updated.gstin,
        invoicePrefix: updated.invoicePrefix,
      },
    });

    revalidatePath("/settings");
    revalidatePath("/dashboard");
    revalidatePath("/invoices");

    return actionOk({
      id: updated.id,
      name: updated.name,
      logoUrl: updated.logoUrl,
      address: updated.address,
      phone: updated.phone,
      email: updated.email,
      gstin: updated.gstin,
      stateCode: updated.stateCode,
      currency: updated.currency,
      timezone: updated.timezone,
      invoicePrefix: updated.invoicePrefix,
      defaultDieselRate: decimalToNumber(updated.defaultDieselRate),
    });
  } catch (error) {
    return handleActionError(error);
  }
}
