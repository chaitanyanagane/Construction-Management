import { describe, expect, it } from "vitest";
import {
  getDayBoundsInTimezone,
  getMonthBoundsInTimezone,
} from "../timezone";

describe("Timezone Boundary Calculations (Asia/Kolkata)", () => {
  it("handles IST early morning (12:30 AM IST / 19:00 UTC previous day) accurately", () => {
    // 2026-12-06T19:00:00.000Z === 2026-12-07 00:30:00 IST
    const ref = new Date("2026-12-06T19:00:00.000Z");
    const bounds = getDayBoundsInTimezone("Asia/Kolkata", ref);

    expect(bounds.dateLabel).toBe("2026-12-07");
    expect(bounds.start.toISOString()).toBe("2026-12-06T18:30:00.000Z");
    expect(bounds.end.toISOString()).toBe("2026-12-07T18:29:59.999Z");
  });

  it("handles IST late night (11:59 PM IST) accurately", () => {
    // 2026-12-06T18:29:00.000Z === 2026-12-06 23:59:00 IST
    const ref = new Date("2026-12-06T18:29:00.000Z");
    const bounds = getDayBoundsInTimezone("Asia/Kolkata", ref);

    expect(bounds.dateLabel).toBe("2026-12-06");
    expect(bounds.start.toISOString()).toBe("2026-12-05T18:30:00.000Z");
    expect(bounds.end.toISOString()).toBe("2026-12-06T18:29:59.999Z");
  });

  it("computes IST month bounds accurately across month turnover", () => {
    // 2026-11-30T19:00:00.000Z === 2026-12-01 00:30:00 IST
    const ref = new Date("2026-11-30T19:00:00.000Z");
    const bounds = getMonthBoundsInTimezone("Asia/Kolkata", ref);

    expect(bounds.dateLabel).toBe("2026-12");
    expect(bounds.start.toISOString()).toBe("2026-11-30T18:30:00.000Z");
    expect(bounds.end.toISOString()).toBe("2026-12-31T18:29:59.999Z");
  });
});
