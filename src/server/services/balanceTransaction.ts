import type { Prisma, PrismaClient } from "@prisma/client";
import { ServiceError } from "./types";

/** Re-read balances after a competing write invalidates a serializable transaction. */
export async function withBalanceLock<T>(
  db: PrismaClient,
  run: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db.$transaction(run, { isolationLevel: "Serializable" });
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "P2034")) throw error;
    }
  }
  throw new ServiceError("CONFLICT", "Balance changed during this payment. Refresh and retry.");
}
