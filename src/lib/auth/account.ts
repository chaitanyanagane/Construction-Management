import { prisma } from "@/lib/db/client";
import { digest } from "./security";
import { hashPassword, verifyPassword } from "./session";

/** Consume the latest unexpired link atomically with its account update. */
export async function consumeLink(link: string, password?: string) {
  const token = link.slice(0, 64);
  const value = digest(token);
  const where = password ? { resetDigest: value } : { verifyDigest: value };
  const state = await prisma.accountSecurity.findUnique({ where, include: { user: true } });
  if (!state || !state.user.isActive) return false;
  const { email, passwordHash, id } = state.user;
  if (digest(token, email, passwordHash) !== link.slice(64)) return false;
  const expires = password ? state.resetExpires : state.verifyExpires;
  if (!expires || expires <= new Date()) return false;
  const next = password ? await hashPassword(password) : null;
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const result = await tx.accountSecurity.updateMany({
      where: {
        userId: id,
        ...where,
        ...(password ? { resetExpires: { gt: now } } : { verifyExpires: { gt: now } }),
        user: { isActive: true, email, passwordHash, memberships: { some: { isActive: true } } },
      },
      data: {
        verifiedEmail: email,
        verifiedAt: now,
        verifyDigest: null,
        verifyExpires: null,
        ...(next ? { resetDigest: null, resetExpires: null } : {}),
      },
    });
    if (!result.count) return false;
    if (next)
      await tx.user.update({
        where: { id, email, passwordHash, isActive: true },
        data: { passwordHash: next },
      });
    return true;
  });
}

/** Recheck the current password and invalidate pending links on change. */
export async function changePassword(id: string, current: string, password: string) {
  const user = await prisma.user.findUnique({ where: { id, isActive: true } });
  if (
    !user ||
    !(await verifyPassword(current, user.passwordHash)) ||
    (await verifyPassword(password, user.passwordHash))
  )
    return false;
  const passwordHash = await hashPassword(password);
  // Both session and link proofs include the previous hash. This also works before the mail migration.
  const updated = await prisma.user.updateMany({
    where: { id, passwordHash: user.passwordHash, isActive: true },
    data: { passwordHash },
  });
  return updated.count === 1;
}
