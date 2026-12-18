import { prisma } from "@/lib/db/client";

export interface LogAuditEventParams {
  organizationId: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}

/**
 * Creates an immutable audit log entry for sensitive changes.
 */
export async function logAuditEvent({
  organizationId,
  userId,
  action,
  entityType,
  entityId,
  metadata,
}: LogAuditEventParams) {
  try {
    return await prisma.auditLog.create({
      data: {
        organizationId,
        userId,
        action,
        entityType,
        entityId,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });
  } catch {
    console.error("Failed to write audit log");
    // Don't throw to avoid cascading secondary failure if audit log fails
    return null;
  }
}
