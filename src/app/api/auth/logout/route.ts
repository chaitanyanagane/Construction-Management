import { NextResponse } from "next/server";
import { clearSessionCookie, getSession } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/audit";

/**
 * Terminates the current user session by clearing the HTTP-only session cookie.
 */
export async function POST(): Promise<NextResponse> {
  const session = await getSession();
  if (session) {
    await logAuditEvent({
      organizationId: session.organizationId,
      userId: session.id,
      action: "AUTH_LOGOUT",
      entityType: "User",
      entityId: session.id,
    });
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
