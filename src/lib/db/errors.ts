/**
 * Safely classifies Prisma / PostgreSQL connection errors without leaking sensitive details.
 */
export function isDatabaseConnectionError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; name?: string; message?: string };
  if (
    err.name === "PrismaClientInitializationError" ||
    err.code === "P1001" ||
    err.code === "P1002" ||
    err.code === "P1003" ||
    err.code === "P2024" ||
    err.code === "P1017"
  ) {
    return true;
  }
  const msg = err.message || "";
  return (
    msg.includes("Can't reach database server") ||
    msg.includes("ECONNREFUSED") ||
    msg.includes("does not exist on the database server")
  );
}

/**
 * Converts internal database or validation errors into safe client-facing error messages.
 */
export function toSafeErrorMessage(error: unknown): string {
  if (isDatabaseConnectionError(error)) {
    return "The database is unavailable. Please try again shortly or contact your administrator.";
  }
  if (error instanceof Error) {
    if (error.message.startsWith("Unauthorized")) return error.message;
    if (error.message.startsWith("Validation")) return error.message;
    if (error.message.startsWith("Conflict")) return error.message;
    if (error.message.startsWith("NotFound")) return error.message;
    if (error.message.includes("Unique constraint")) {
      return "A record with this unique identifier already exists.";
    }
    return error.message;
  }
  return "An unexpected server error occurred.";
}
