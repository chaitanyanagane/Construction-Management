import { expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { withBalanceLock } from "../balanceTransaction";

it("retries a serialization conflict and propagates unrelated failures", async () => {
  const conflict = Object.assign(new Error("collision"), { code: "P2034" });
  const transaction = vi.fn().mockRejectedValueOnce(conflict).mockResolvedValueOnce(42);
  const db = { $transaction: transaction } as unknown as PrismaClient;
  const operation = async () => 42;
  expect(await withBalanceLock(db, operation)).toBe(42);
  expect(transaction).toHaveBeenCalledWith(operation, { isolationLevel: "Serializable" });
  transaction.mockRejectedValueOnce(new Error("unavailable"));
  await expect(withBalanceLock(db, operation)).rejects.toThrow("unavailable");
  expect(transaction).toHaveBeenCalledTimes(3);
});
