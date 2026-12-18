import { describe, expect, it } from "vitest";
import { remainingStock } from "./stock";
import { catalog, catalogKey } from "./catalog";
import { reportPeriod } from "./formatting/period";
import { canVisit } from "@/components/layout/navigation";
import { invoiceName } from "./pdf/preview";

describe("plant workflows", () => {
  it("keeps size variants distinct and preserves the two unset prices", () => {
    expect(new Set(catalog.map(([, name]) => catalogKey(name))).size).toBe(11);
    expect(catalog.filter(([, , rate]) => rate === null).map(([, name]) => name)).toEqual([
      "Plaster Sand",
      "20 mm VSI",
    ]);
    expect(catalogKey("20mm Basalt Aggregate")).toBe(catalogKey("20 mm"));
    expect(catalogKey("Crusher Dust")).toBe("DUST");
  });
  it("counts dispatch once during billing and exposes shortages", () => {
    const stock = { opening: 1, production: 10.003, adjustment: -1, sold: 6, unbilled: 2 };
    expect(remainingStock(stock)).toBe(2.003);
    expect(remainingStock({ ...stock, sold: 8, unbilled: 0 })).toBe(2.003);
    expect(remainingStock({ ...stock, sold: 10 })).toBe(-1.997);
    expect(canVisit("OWNER", "/production")).toBe(true);
  });
  it("uses IST calendar boundaries", () => {
    const date = "2024-02-29";
    expect(reportPeriod("monthly", date).range?.lte.toISOString()).toBe("2024-02-29T18:29:59.999Z");
    expect(reportPeriod("daily", date).range?.gte.toISOString()).toBe("2024-02-28T18:30:00.000Z");
    expect(reportPeriod("yearly", date).range?.gte.toISOString()).toBe("2023-12-31T18:30:00.000Z");
    expect(reportPeriod("all", date).range).toBeUndefined();
  });
  it("removes the plant suffix from documents only", () => {
    expect(invoiceName("Salunkhe Stone Crusher & M-Sand Plant")).toBe("Salunkhe Stone Crusher");
    expect(invoiceName("Salunkhe Stone Crusher and EM Sand Plant")).toBe("Salunkhe Stone Crusher");
    expect(invoiceName("Another Company")).toBe("Another Company");
  });
});
