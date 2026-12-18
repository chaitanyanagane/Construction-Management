import { isDatabaseConnectionError, toSafeErrorMessage } from "@/lib/db/errors";
import { ServiceError } from "@/server/services/types";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; isDbDisconnected?: boolean };

export function actionOk<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function actionErr<T = never>(
  error: string,
  isDbDisconnected = false
): ActionResult<T> {
  return { ok: false, error, isDbDisconnected };
}

/**
 * Maps known service/permission/DB errors into safe user-facing action responses.
 */
export function handleActionError<T = never>(error: unknown): ActionResult<T> {
  if (error instanceof ServiceError) {
    return actionErr<T>(error.message);
  }
  if (isDatabaseConnectionError(error)) {
    return actionErr<T>(
      "PostgreSQL database is not connected. Configure DATABASE_URL to enable live operations.",
      true
    );
  }
  return actionErr<T>(toSafeErrorMessage(error));
}
