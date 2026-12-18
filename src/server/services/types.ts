import type { Role } from "@/lib/permissions";

export interface ServiceActor {
  userId: string;
  organizationId: string;
  role: Role;
}

export class ServiceError extends Error {
  readonly code: "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "VALIDATION";

  constructor(
    code: "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "VALIDATION",
    message: string
  ) {
    super(message);
    this.name = "ServiceError";
    this.code = code;
  }
}

export function decimalToNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  if (
    value !== null &&
    typeof value === "object" &&
    "toNumber" in value &&
    typeof (value as { toNumber: unknown }).toNumber === "function"
  ) {
    return (value as { toNumber: () => number }).toNumber();
  }
  return Number(value ?? 0);
}
