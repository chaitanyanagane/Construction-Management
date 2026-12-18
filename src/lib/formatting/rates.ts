import { getDayBoundsInTimezone } from "./timezone";

/** Match the rate in force on a business calendar day, including legacy timestamped revisions. */
export function rateOnDay(
  history: { materialId: string; effectiveFrom: string; effectiveTo: string | null; rate: number }[],
  materialId: string,
  day: string,
  timezone?: string,
) {
  if (!day) return 0;
  return (
    history.find(
      (r) =>
        r.materialId === materialId &&
        getDayBoundsInTimezone(timezone, new Date(r.effectiveFrom)).dateLabel <= day &&
        (!r.effectiveTo || getDayBoundsInTimezone(timezone, new Date(r.effectiveTo)).dateLabel > day),
    )?.rate ?? 0
  );
}

/** Shared interval filter for current catalog prices. */
export function effectiveAt(date: Date) {
  return { effectiveFrom: { lte: date }, OR: [{ effectiveTo: null }, { effectiveTo: { gt: date } }] };
}

export interface PriceChange {
  customerId: string;
  materialId: string;
  day: string;
  rate: number | null;
}

/** Resolve a negotiated price from newest-first changes, including explicit returns to catalog rates. */
export function agreedRate(changes: PriceChange[], customerId: string, materialId: string, day: string) {
  return (
    changes.find((c) => c.customerId === customerId && c.materialId === materialId && c.day <= day)?.rate ?? null
  );
}
