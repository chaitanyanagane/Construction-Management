import { describe, expect, it } from "vitest";
import { ageBalances, csvRow, quantitiesByUnit } from "../reports";
import { rateOnDay } from "../rates";
import { ledgerPage, pageWindow } from "@/lib/ledger";
import { canVisit } from "@/components/layout/navigation";

describe("Business reporting", () => {
  it("ages balances by IST day including all bucket edges", () => {
    const rows = [-1, 0, 30, 31, 60, 61, 90, 91].map((days) => ({
      invoiceDate: new Date(Date.parse("2026-12-13T19:00:00Z") - days * 86400000),
      balanceDue: 2.5,
    }));
    expect(ageBalances(rows, "2026-12-14")).toEqual([2.5, 5, 5, 5, 2.5]);
  });
  it("uses exclusive rate ends and never invents a historical price", () => {
    const history = [
      { materialId: "a", rate: 200, effectiveFrom: "2026-12-02", effectiveTo: null },
      { materialId: "a", rate: 100, effectiveFrom: "2026-12-01", effectiveTo: "2026-12-02" },
    ];
    expect(rateOnDay(history, "a", "2026-11-30")).toBe(0);
    expect(rateOnDay(history, "a", "2026-12-01")).toBe(100);
    expect(rateOnDay(history, "a", "2026-12-02")).toBe(200);
  });
  it("keeps dissimilar units separate", () => {
    expect(
      quantitiesByUnit([
        { unit: "MT", quantity: 1 },
        { unit: "Brass", quantity: 3 },
        { unit: "MT", quantity: 4 },
      ]),
    ).toEqual([
      ["MT", 5],
      ["Brass", 3],
    ]);
  });
  it("escapes CSV quotes and formula prefixes without changing numeric cells", () => {
    expect(csvRow(['a,"b"', "=test", -2])).toBe('"a,""b""","\'=test",-2\r\n');
  });
  it("permits records beyond 500 and protects bad offsets", () => {
    expect(pageWindow(27)).toEqual({ skip: 520, take: 20 });
    expect(ledgerPage("-10")).toBe(1);
    expect(pageWindow()).toEqual({});
  });
  it("limits operator navigation to operations", () => {
    expect(canVisit("OPERATOR", "/dashboard")).toBe(false);
    expect(canVisit("OPERATOR", "/diesel")).toBe(true);
    expect(canVisit("ACCOUNTANT", "/diesel")).toBe(false);
  });
});
