import { z } from "zod";
import { getDayBoundsInTimezone } from "./timezone";

/** Use calendar boundaries in the plant's time zone, including leap days. */
export function reportPeriod(period: string, day: string, timezone?: string) {
  const date = z.string().date().parse(day);
  const mode = z.enum(["daily", "monthly", "yearly", "all"]).parse(period);
  if (mode === "all") return { label: "All dates", range: undefined };
  const [year, month] = date.split("-").map(Number);
  const first = mode === "yearly" ? year + "-01-01" : mode === "monthly" ? date.slice(0, 7) + "-01" : date;
  const last =
    mode === "yearly"
      ? year + "-12-31"
      : mode === "monthly"
        ? new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10)
        : date;
  const bounds = (d: string) => getDayBoundsInTimezone(timezone, new Date(d + "T06:00:00Z"));
  return {
    label: first === last ? first : first + " to " + last,
    range: { gte: bounds(first).start, lte: bounds(last).end },
  };
}
