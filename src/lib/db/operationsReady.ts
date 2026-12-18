import type { Prisma } from "@prisma/client";

/** Allow the previous schema during rollout, but never ignore a partial migration. */
export async function operationsReady(db: Pick<Prisma.TransactionClient, "$queryRaw">) {
  const [row] = await db.$queryRaw<{ installed: number }[]>`
   SELECT count(*)::int AS installed FROM pg_catalog.pg_class
   WHERE oid IN (to_regclass('daily_counts'),to_regclass('contract_prices'),to_regclass('dispatch_trips'))
 `;
  if (row.installed === 0) return false;
  if (row.installed !== 3) throw new Error("Operations migration incomplete.");
  return true;
}
