import { createHash, randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";

/** Bind sessions and links to the credential that issued them. */
export function digest(...values: string[]) {
  return createHash("sha256").update(JSON.stringify(values)).digest("hex");
}

/** Generate 256 bits of single-use entropy. */
export function newToken() {
  return randomBytes(32).toString("hex");
}

/** Keep database details, personal data and credentials out of logs. */
export function authIncident(stage: string, error: unknown) {
  const id = randomUUID();
  const code = (error as { code?: string })?.code;
  console.error("Authentication failure", {
    stage,
    id,
    code: code && /^P\d{4}$/.test(code) ? code : "internal",
  });
  return id;
}

const password = z
  .string()
  .min(15)
  .refine((value) => Buffer.byteLength(value) <= 72 && !!value.trim());
const token = z.string().regex(/^[a-f0-9]{128}$/);
export const accountRequest = z.discriminatedUnion("action", [
  z.object({ action: z.literal("forgot"), email: z.string().trim().email().max(254).toLowerCase() }),
  z.object({ action: z.literal("verify"), token }),
  z.object({ action: z.literal("reset"), token, password }),
  z.object({ action: z.literal("send") }),
  z.object({ action: z.literal("change"), current: z.string().min(1).max(1024), password }),
]);
