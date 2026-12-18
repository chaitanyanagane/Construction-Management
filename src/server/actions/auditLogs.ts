"use server";
import { pageWindow } from "@/lib/ledger";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { actionOk, handleActionError, type ActionResult } from "./actionResult";

export interface AuditLogDTO {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: string | null;
  timestamp: string;
  userName: string;
  userEmail: string;
}

/**
 * Fetches immutable audit trail entries scoped to the organization.
 */
export async function listAuditLogsAction(
  entityTypeFilter?: string,
  page = 1,
): Promise<ActionResult<{ rows: AuditLogDTO[]; total: number }>> {
  try {
    const session = await requirePermission("audit:read");

    const where: Prisma.AuditLogWhereInput = {
      organizationId: session.organizationId,
      ...(entityTypeFilter && entityTypeFilter !== "ALL" ? { entityType: entityTypeFilter } : {}),
    };
    const total = await prisma.auditLog.count({ where });
    const logs = await prisma.auditLog.findMany({
      where,
      ...pageWindow(page),
      include: {
        user: { select: { name: true, email: true } },
      },
      orderBy: [{ timestamp: "desc" }, { id: "desc" }],
    });

    return actionOk({
      total,
      rows: logs.map((log) => ({
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        metadata: log.metadata,
        timestamp: log.timestamp.toISOString(),
        userName: log.user.name,
        userEmail: log.user.email,
      })),
    });
  } catch (error) {
    return handleActionError(error);
  }
}
