"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { customerSchema } from "@/lib/validation/schemas";
import { logAuditEvent } from "@/lib/audit";
import { decimalToNumber } from "@/server/services/types";
import {
  actionErr,
  actionOk,
  handleActionError,
  type ActionResult,
} from "./actionResult";

export interface CustomerDTO {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  gstin: string | null;
  billingAddress: string;
  shippingAddress: string | null;
  stateCode: string;
  isActive: boolean;
  invoiceCount: number;
  totalBilled: number;
  outstandingBalance: number;
}

/**
 * Lists customers scoped to the organization with live outstanding balances.
 */
export async function listCustomersAction(
  search?: string
): Promise<ActionResult<CustomerDTO[]>> {
  try {
    const session = await requirePermission("customers:read");
    const q = search?.trim();

    const customers = await prisma.customer.findMany({
      where: {
        organizationId: session.organizationId,
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { phone: { contains: q } },
                { gstin: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        invoices: {
          where: { status: { not: "CANCELLED" } },
          select: { total: true, balanceDue: true, status: true },
        },
      },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });

    const data: CustomerDTO[] = customers.map((c) => {
      const validInvoices = c.invoices.filter((inv) => inv.status !== "DRAFT");
      const totalBilled = validInvoices.reduce(
        (sum, inv) => sum + decimalToNumber(inv.total),
        0
      );
      const outstandingBalance = validInvoices.reduce(
        (sum, inv) => sum + decimalToNumber(inv.balanceDue),
        0
      );
      return {
        id: c.id,
        name: c.name,
        phone: c.phone,
        email: c.email,
        gstin: c.gstin,
        billingAddress: c.billingAddress,
        shippingAddress: c.shippingAddress,
        stateCode: c.stateCode,
        isActive: c.isActive,
        invoiceCount: validInvoices.length,
        totalBilled,
        outstandingBalance,
      };
    });

    return actionOk(data);
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Creates a customer after checking for duplicate phone or GSTIN in the org.
 */
export async function createCustomerAction(
  input: unknown
): Promise<ActionResult<CustomerDTO>> {
  try {
    const session = await requirePermission("customers:create");
    const parsed = customerSchema.safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid customer input.");
    }

    const {
      name,
      phone,
      email,
      gstin,
      billingAddress,
      shippingAddress,
      stateCode,
    } = parsed.data;

    const cleanGstin = gstin?.trim().toUpperCase() || null;

    const duplicate = await prisma.customer.findFirst({
      where: {
        organizationId: session.organizationId,
        OR: [{ phone }, ...(cleanGstin ? [{ gstin: cleanGstin }] : [])],
      },
    });

    if (duplicate) {
      const reason =
        duplicate.phone === phone
          ? `Phone ${phone}`
          : `GSTIN ${cleanGstin ?? ""}`;
      return actionErr(
        `Possible duplicate customer detected (${reason} matches "${duplicate.name}").`
      );
    }

    const created = await prisma.customer.create({
      data: {
        organizationId: session.organizationId,
        name,
        phone,
        email: email?.trim() || null,
        gstin: cleanGstin,
        billingAddress,
        shippingAddress: shippingAddress?.trim() || null,
        stateCode,
        isActive: true,
      },
    });

    await logAuditEvent({
      organizationId: session.organizationId,
      userId: session.id,
      action: "CUSTOMER_CREATED",
      entityType: "Customer",
      entityId: created.id,
      metadata: { name: created.name, phone: created.phone },
    });

    revalidatePath("/customers");
    revalidatePath("/invoices/new");
    revalidatePath("/dashboard");

    return actionOk({
      id: created.id,
      name: created.name,
      phone: created.phone,
      email: created.email,
      gstin: created.gstin,
      billingAddress: created.billingAddress,
      shippingAddress: created.shippingAddress,
      stateCode: created.stateCode,
      isActive: created.isActive,
      invoiceCount: 0,
      totalBilled: 0,
      outstandingBalance: 0,
    });
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Updates an existing customer within the caller's organization.
 */
export async function updateCustomerAction(
  customerId: string,
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requirePermission("customers:update");
    const parsed = customerSchema.safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid customer input.");
    }

    const existing = await prisma.customer.findFirst({
      where: { id: customerId, organizationId: session.organizationId },
    });
    if (!existing) {
      return actionErr("Customer not found.");
    }

    await prisma.customer.update({
      where: { id: existing.id },
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
        email: parsed.data.email?.trim() || null,
        gstin: parsed.data.gstin?.trim().toUpperCase() || null,
        billingAddress: parsed.data.billingAddress,
        shippingAddress: parsed.data.shippingAddress?.trim() || null,
        stateCode: parsed.data.stateCode,
      },
    });

    await logAuditEvent({
      organizationId: session.organizationId,
      userId: session.id,
      action: "CUSTOMER_UPDATED",
      entityType: "Customer",
      entityId: existing.id,
    });

    revalidatePath("/customers");
    revalidatePath("/invoices/new");
    return actionOk({ id: existing.id });
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Toggles customer active status without deleting historical invoices.
 */
export async function toggleCustomerActiveAction(
  customerId: string
): Promise<ActionResult<{ id: string; isActive: boolean }>> {
  try {
    const session = await requirePermission("customers:update");
    const existing = await prisma.customer.findFirst({
      where: { id: customerId, organizationId: session.organizationId },
    });
    if (!existing) {
      return actionErr("Customer not found.");
    }

    const updated = await prisma.customer.update({
      where: { id: existing.id },
      data: { isActive: !existing.isActive },
    });

    await logAuditEvent({
      organizationId: session.organizationId,
      userId: session.id,
      action: updated.isActive ? "CUSTOMER_ACTIVATED" : "CUSTOMER_DEACTIVATED",
      entityType: "Customer",
      entityId: updated.id,
    });

    revalidatePath("/customers");
    revalidatePath("/invoices/new");
    return actionOk({ id: updated.id, isActive: updated.isActive });
  } catch (error) {
    return handleActionError(error);
  }
}
