import React from "react";
import { Database, AlertCircle } from "lucide-react";

interface DatabaseNoticeProps {
  isDbDisconnected?: boolean;
  error?: string | null;
}

/**
 * Displays a restrained operational banner when PostgreSQL is unreachable
 * or when a server query returns a validation/permission message.
 */
export function DatabaseNotice({
  isDbDisconnected,
  error,
}: DatabaseNoticeProps) {
  if (!isDbDisconnected && !error) {
    return null;
  }

  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 shadow-xs"
    >
      {isDbDisconnected ? (
        <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      )}
      <div className="space-y-0.5">
        <div className="font-bold text-amber-950">
          {isDbDisconnected
            ? "PostgreSQL Database Not Connected"
            : "Notice"}
        </div>
        <p className="text-amber-800">
          {error ||
            "Configure DATABASE_URL and run Prisma migrations to persist and view live crusher operations."}
        </p>
      </div>
    </div>
  );
}
