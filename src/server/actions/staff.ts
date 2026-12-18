"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { hashPassword, requirePermission } from "@/lib/auth/session";
import { staffInviteSchema } from "@/lib/validation/schemas";
import { logAuditEvent } from "@/lib/audit";
import type { Role } from "@/lib/permissions";
import {
  actionErr,
  actionOk,
  handleActionError,
  type ActionResult,
} from "./actionResult";

export interface StaffMemberDTO {
  membershipId: string;
  userId: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
}

/**
 * Lists all staff memberships in the caller's organization.
 */
export async function listStaffAction(): Promise<ActionResult<StaffMemberDTO[]>> {
  try {
    const session = await requirePermission("staff:manage");

    const rows = await prisma.membership.findMany({
      where: { organizationId: session.organizationId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            lastLoginAt: true,
          },
        },
      },
      orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
    });

    return actionOk(
      rows.map((m) => ({
        membershipId: m.id,
        userId: m.userId,
        name: m.user.name,
        email: m.user.email,
        role: m.role as Role,
        isActive: m.isActive && m.user.isActive,
        lastLoginAt: m.user.lastLoginAt ? m.user.lastLoginAt.toISOString() : null,
      }))
    );
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Creates a new staff user & membership or attaches an existing user to this organization.
 */
export async function createStaffMemberAction(
  input: unknown
): Promise<ActionResult<StaffMemberDTO>> {
  try {
    const session = await requirePermission("staff:manage");
    const parsed = staffInviteSchema.safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid staff details.");
    }

    const email = parsed.data.email.trim().toLowerCase();
    const passwordHash = await hashPassword(parsed.data.temporaryPassword);

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      const existingMembership = await prisma.membership.findUnique({
        where: {
          organizationId_userId: {
            organizationId: session.organizationId,
            userId: existingUser.id,
          },
        },
      });
      if (existingMembership) {
        return actionErr("A user with this email is already part of your organization.");
      }
    }

    const created = await prisma.$transaction(async (tx) => {
      const user =
        existingUser ??
        (await tx.user.create({
          data: {
            name: parsed.data.name.trim(),
            email,
            passwordHash,
            isActive: true,
          },
        }));

      const membership = await tx.membership.create({
        data: {
          organizationId: session.organizationId,
          userId: user.id,
          role: parsed.data.role,
          isActive: true,
        },
      });

      return { user, membership };
    });

    await logAuditEvent({
      organizationId: session.organizationId,
      userId: session.id,
      action: "STAFF_ADDED",
      entityType: "Membership",
      entityId: created.membership.id,
      metadata: { email, role: parsed.data.role },
    });

    revalidatePath("/staff");
    return actionOk({
      membershipId: created.membership.id,
      userId: created.user.id,
      name: created.user.name,
      email: created.user.email,
      role: created.membership.role as Role,
      isActive: true,
      lastLoginAt: created.user.lastLoginAt
        ? created.user.lastLoginAt.toISOString()
        : null,
    });
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Updates a staff member's role or active status while protecting the last OWNER.
 */
export async function updateStaffMembershipAction(
  membershipId: string,
  updates: { role?: Role; isActive?: boolean }
): Promise<ActionResult<{ membershipId: string }>> {
  try {
    const session = await requirePermission("staff:manage");

    const target = await prisma.membership.findFirst({
      where: {
        id: membershipId,
        organizationId: session.organizationId,
      },
    });
    if (!target) {
      return actionErr("Staff membership not found.");
    }

    if (
      target.role === "OWNER" &&
      ((updates.role && updates.role !== "OWNER") || updates.isActive === false)
    ) {
      const otherActiveOwners = await prisma.membership.count({
        where: {
          organizationId: session.organizationId,
          role: "OWNER",
          isActive: true,
          id: { not: target.id },
        },
      });
      if (otherActiveOwners === 0) {
        return actionErr("Cannot demote or deactivate the last active Owner.");
      }
    }

    await prisma.membership.update({
      where: { id: target.id },
      data: {
        ...(updates.role ? { role: updates.role } : {}),
        ...(typeof updates.isActive === "boolean"
          ? { isActive: updates.isActive }
          : {}),
      },
    });

    await logAuditEvent({
      organizationId: session.organizationId,
      userId: session.id,
      action: "STAFF_UPDATED",
      entityType: "Membership",
      entityId: target.id,
      metadata: updates,
    });

    revalidatePath("/staff");
    return actionOk({ membershipId: target.id });
  } catch (error) {
    return handleActionError(error);
  }
}
