import { roundCurrency } from "@/lib/tax/engine";

/** Reconcile measured balances to signed book movements without posting adjustments. */
export function reconcile(opening: number, inflow: number, outflow: number, measured: number | null) {
  const movement = roundCurrency(inflow - outflow);
  const expected = roundCurrency(opening + movement);
  return { movement, expected, variance: measured === null ? null : roundCurrency(measured - expected) };
}
