import { digest, authIncident } from "./security";
import bcrypt from "bcryptjs";
import { readWithReconnect } from "@/lib/db/recovery";
import { cookies } from "next/headers";
import { assertPermission, Permission, Role } from "@/lib/permissions";
import { prisma } from "@/lib/db/client";
import { SESSION_COOKIE_NAME, SESSION_TTL_SECONDS, signSessionToken, verifySessionToken } from "./token";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  organizationId: string;
  orgName: string;
  timezone?: string;
  dieselRate?: number;
  role: Role;
}

/**
 * Compares plain text password against hashed password.
 */
export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/**
 * Hashes a plaintext password securely using bcrypt.
 */
export async function hashPassword(plain: string): Promise<string> {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plain, salt);
}

/**
 * Issues an HTTP-only, SameSite=Lax session cookie for an authenticated member.
 */
export async function createSessionCookie(user: SessionUser, passwordHash: string): Promise<void> {
  const token = await signSessionToken({
    credential: digest(passwordHash),
    sub: user.id,
    name: user.name,
    email: user.email,
    organizationId: user.organizationId,
    orgName: user.orgName,
    role: user.role,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

/**
 * Clears the session cookie on logout.
 */
export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Resolves the authenticated session user from the signed cookie and verifies
 * active status and role membership in PostgreSQL.
 */
export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  try {
    const membership = await readWithReconnect(() =>
      prisma.membership.findUnique({
        where: {
          organizationId_userId: {
            organizationId: payload.organizationId,
            userId: payload.sub,
          },
        },
        include: {
          user: { select: { passwordHash: true, id: true, name: true, email: true, isActive: true } },
          organization: { select: { id: true, name: true, timezone: true, defaultDieselRate: true } },
        },
      }),
    );

    if (
      !membership ||
      payload.credential !== digest(membership.user.passwordHash) ||
      !membership.isActive ||
      !membership.user.isActive
    ) {
      return null;
    }

    return {
      id: membership.user.id,
      name: membership.user.name,
      email: membership.user.email,
      organizationId: membership.organization.id,
      orgName: membership.organization.name,
      timezone: membership.organization.timezone,
      dieselRate: Number(membership.organization.defaultDieselRate),
      role: membership.role as Role,
    };
  } catch (error) {
    authIncident("session", error);
    // Fail closed if DB is unavailable or verification fails
    return null;
  }
}

/**
 * Requires a valid authenticated session or throws an Unauthorized error.
 */
export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthorized: Authentication required.");
  }
  return session;
}

/**
 * Requires both an authenticated session and a specific server-side permission.
 */
export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const session = await requireSession();
  assertPermission(session.role, permission);
  return session;
}
