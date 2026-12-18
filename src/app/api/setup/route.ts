import { NextResponse, type NextRequest } from "next/server";
import { readWithReconnect } from "@/lib/db/recovery";
import { prisma } from "@/lib/db/client";
import { createSessionCookie, hashPassword } from "@/lib/auth/session";
import { setupOwnerSchema } from "@/lib/validation/schemas";
import { toSafeErrorMessage } from "@/lib/db/errors";

function slugifyOrgName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "stone-crusher";
}

/**
 * Checks whether initial system owner onboarding is required.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const userCount = await readWithReconnect(() => prisma.user.count());
    return NextResponse.json({
      dbConnected: true,
      needsSetup: userCount === 0,
    });
  } catch {
    return NextResponse.json({ dbConnected: false, needsSetup: false }, { status: 503 });
  }
}

/**
 * Creates the initial Organization and OWNER account strictly when zero users exist.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const existingUsers = await prisma.user.count();
    if (existingUsers > 0) {
      return NextResponse.json(
        { error: "Initial setup has already been completed. Please sign in." },
        { status: 409 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = setupOwnerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid setup details." },
        { status: 400 }
      );
    }

    const {
      orgName,
      gstin,
      address,
      phone,
      orgEmail,
      ownerName,
      ownerEmail,
      ownerPassword,
    } = parsed.data;

    const normalizedOwnerEmail = ownerEmail.trim().toLowerCase();
    const passwordHash = await hashPassword(ownerPassword);
    const slug = slugifyOrgName(orgName);
    const stateCode = gstin.slice(0, 2);

    const created = await prisma.$transaction(async (tx) => {
      const countInsideTx = await tx.user.count();
      if (countInsideTx > 0) {
        throw new Error("SETUP_ALREADY_COMPLETED");
      }

      const org = await tx.organization.create({
        data: {
          name: orgName.trim(),
          slug,
          address: address.trim(),
          phone: phone.trim(),
          email: orgEmail.trim().toLowerCase(),
          stateCode,
          gstin: gstin.trim().toUpperCase(),
        },
      });

      const user = await tx.user.create({
        data: {
          name: ownerName.trim(),
          email: normalizedOwnerEmail,
          passwordHash,
          isActive: true,
          lastLoginAt: new Date(),
        },
      });

      await tx.membership.create({
        data: {
          organizationId: org.id,
          userId: user.id,
          role: "OWNER",
          isActive: true,
        },
      });

      await tx.auditLog.create({
        data: {
          organizationId: org.id,
          userId: user.id,
          action: "ORG_INITIALIZED",
          entityType: "Organization",
          entityId: org.id,
          metadata: JSON.stringify({ ownerEmail: normalizedOwnerEmail }),
        },
      });

      return { org, user };
    });

    const sessionUser = {
      id: created.user.id,
      email: created.user.email,
      name: created.user.name,
      organizationId: created.org.id,
      orgName: created.org.name,
      role: "OWNER" as const,
    };

    await createSessionCookie(sessionUser,passwordHash);

    return NextResponse.json({ user: sessionUser }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "SETUP_ALREADY_COMPLETED") {
      return NextResponse.json(
        { error: "Initial setup has already been completed. Please sign in." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: toSafeErrorMessage(error) },
      { status: 500 }
    );
  }
}
