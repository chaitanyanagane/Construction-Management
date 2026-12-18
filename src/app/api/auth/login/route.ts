import { authIncident, digest } from "@/lib/auth/security";
import { NextResponse, type NextRequest } from "next/server";
import { readWithReconnect } from "@/lib/db/recovery";
import { prisma } from "@/lib/db/client";
import { createSessionCookie, verifyPassword } from "@/lib/auth/session";
import { checkRateLimit, resetRateLimit } from "@/lib/auth/rateLimit";
import { loginSchema } from "@/lib/validation/schemas";
import { isDatabaseConnectionError, toSafeErrorMessage } from "@/lib/db/errors";
import { logAuditEvent } from "@/lib/audit";
import type { Role } from "@/lib/permissions";

function extractClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

/**
 * Authenticates a user with email & password, checks active membership,
 * sets an HTTP-only HMAC-signed session cookie, and logs the login event.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  let stage = "request";
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid login credentials." },
        { status: 400 },
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const clientIp = extractClientIp(request);
    const rateKey = "login:" + digest(clientIp, email);
    const rate = checkRateLimit(rateKey, 5, 15 * 60 * 1000);

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many login attempts. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        },
      );
    }

    stage = "lookup";
    const user = await readWithReconnect(() =>
      prisma.user.findUnique({
        where: { email },
        include: {
          memberships: {
            where: { isActive: true },
            include: {
              organization: {
                select: { id: true, name: true },
              },
            },
            orderBy: { createdAt: "asc" },
            take: 1,
          },
        },
      }),
    );

    if (!user || !user.isActive || !user.passwordHash) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    stage = "password";
    const passwordValid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!passwordValid) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const activeMembership = user.memberships[0];
    if (!activeMembership) {
      return NextResponse.json(
        { error: "No active organization membership found for this account." },
        { status: 403 },
      );
    }

    resetRateLimit(rateKey);

    stage = "last-login";
    await prisma.user.update({
      where: { id: user.id, passwordHash: user.passwordHash, isActive: true },
      data: { lastLoginAt: new Date() },
    });

    const sessionUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      organizationId: activeMembership.organizationId,
      orgName: activeMembership.organization.name,
      role: activeMembership.role as Role,
    };

    stage = "cookie";
    await createSessionCookie(sessionUser, user.passwordHash);

    await logAuditEvent({
      organizationId: activeMembership.organizationId,
      userId: user.id,
      action: "AUTH_LOGIN",
      entityType: "User",
      entityId: user.id,
      metadata: { role: activeMembership.role },
    });

    return NextResponse.json({
      user: sessionUser,
    });
  } catch (error) {
    const reference = authIncident(stage, error);
    return NextResponse.json(
      {
        error:
          (isDatabaseConnectionError(error)
            ? toSafeErrorMessage(error)
            : "Sign in failed. Please contact your administrator.") +
          " Reference " +
          reference,
      },
      { status: isDatabaseConnectionError(error) ? 503 : 500 },
    );
  }
}
