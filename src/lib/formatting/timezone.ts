export interface DateRange {
  start: Date;
  end: Date;
  dateLabel: string;
}

function getTimezoneParts(
  date: Date,
  timeZone: string
): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const lookup = (type: Intl.DateTimeFormatPartTypes): number => {
    const val = parts.find((p) => p.type === type)?.value ?? "0";
    return Number(val === "24" ? "0" : val);
  };

  return {
    year: lookup("year"),
    month: lookup("month"),
    day: lookup("day"),
    hour: lookup("hour"),
    minute: lookup("minute"),
    second: lookup("second"),
  };
}

function getTimezoneOffsetMs(date: Date, timeZone: string): number {
  const tzParts = getTimezoneParts(date, timeZone);
  const asUtc = Date.UTC(
    tzParts.year,
    tzParts.month - 1,
    tzParts.day,
    tzParts.hour,
    tzParts.minute,
    tzParts.second
  );
  const actualUtcSec = Math.floor(date.getTime() / 1000) * 1000;
  return asUtc - actualUtcSec;
}

/**
 * Computes exact UTC timestamps for 00:00:00.000 to 23:59:59.999
 * in the configured IANA business timezone (default: Asia/Kolkata).
 */
export function getDayBoundsInTimezone(
  timeZone = "Asia/Kolkata",
  referenceDate = new Date()
): DateRange {
  const tz = getTimezoneParts(referenceDate, timeZone);
  const offsetMs = getTimezoneOffsetMs(referenceDate, timeZone);

  const localStartUtc = Date.UTC(tz.year, tz.month - 1, tz.day, 0, 0, 0, 0);
  const start = new Date(localStartUtc - offsetMs);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);

  const dateLabel = `${tz.year}-${String(tz.month).padStart(2, "0")}-${String(tz.day).padStart(2, "0")}`;
  return { start, end, dateLabel };
}

/**
 * Computes exact UTC timestamps for the start and end of the current calendar month
 * in the configured IANA business timezone (default: Asia/Kolkata).
 */
export function getMonthBoundsInTimezone(
  timeZone = "Asia/Kolkata",
  referenceDate = new Date()
): DateRange {
  const tz = getTimezoneParts(referenceDate, timeZone);
  const offsetMs = getTimezoneOffsetMs(referenceDate, timeZone);

  const monthStartUtc = Date.UTC(tz.year, tz.month - 1, 1, 0, 0, 0, 0);
  const nextMonthUtc = Date.UTC(tz.year, tz.month, 1, 0, 0, 0, 0);

  const start = new Date(monthStartUtc - offsetMs);
  const end = new Date(nextMonthUtc - offsetMs - 1);
  const dateLabel = `${tz.year}-${String(tz.month).padStart(2, "0")}`;

  return { start, end, dateLabel };
}
