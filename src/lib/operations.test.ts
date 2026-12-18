import { expect, it } from "vitest";
import { agreedRate } from "./formatting/rates";
import { reconcile } from "./reconciliation";
import { canVisit } from "@/components/layout/navigation";

it("resolves the right customer and date, including a return to catalog", () => {
  const row = { customerId: "A", materialId: "B", day: "2026-01-05", rate: 500 };
  const schedule = [{ ...row, day: "2026-02-01", rate: null }, row];
  expect(agreedRate(schedule, "A", "B", "2026-01-04")).toBeNull();
  expect(agreedRate(schedule, "A", "B", "2026-01-05")).toBe(500);
  expect(agreedRate(schedule, "A", "B", "2026-02-01")).toBeNull();
  expect(agreedRate(schedule, "C", "B", "2026-01-05")).toBeNull();
});
it("reports a shortage without replacing book stock", () => {
  expect(reconcile(150, 100, 110.25, 135)).toEqual({ movement: -10.25, expected: 139.75, variance: -4.75 });
});
it("distinguishes missing physical counts from zero", () => {
  expect(reconcile(5, 0, 0, null).variance).toBeNull();
  expect(reconcile(5, 0, 0, 0).variance).toBe(-5);
});
it("limits the operations registers to assigned roles", () => {
  expect(canVisit("MANAGER", "/dispatch")).toBe(true);
  expect(canVisit("OPERATOR", "/dispatch")).toBe(false);
  expect(canVisit("OPERATOR", "/tank")).toBe(true);
  expect(canVisit("ACCOUNTANT", "/closing")).toBe(true);
  expect(canVisit("MANAGER", "/closing")).toBe(false);
});
