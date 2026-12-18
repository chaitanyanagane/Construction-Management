import { roundCurrency } from "@/lib/tax/engine";
import { getDayBoundsInTimezone } from "./timezone";

export const ageLabels = ["Future", "0–30 days", "31–60 days", "61–90 days", "91+ days"];

/** Age balances by local calendar days since issue, without assuming credit terms. */
export function ageBalances(
  rows: { invoiceDate: Date; balanceDue: unknown }[],
  today: string,
  zone?: string,
) {
  const totals = ageLabels.map(() => 0);
  for (const row of rows) {
    const day = getDayBoundsInTimezone(zone, row.invoiceDate).dateLabel;
    const age = (Date.parse(today) - Date.parse(day)) / 86400000;
    const index = age < 0 ? 0 : age <= 30 ? 1 : age <= 60 ? 2 : age <= 90 ? 3 : 4;
    totals[index] = roundCurrency(totals[index] + Number(row.balanceDue));
  }
  return totals;
}

/** Keep incompatible measurements separate. */
export function quantitiesByUnit(rows: { quantity: number; unit: string }[]) {
  const totals = new Map<string, number>();
  for (const { unit, quantity } of rows) totals.set(unit, (totals.get(unit) ?? 0) + quantity);
  return Array.from(totals);
}

/** Quote text and keep spreadsheet formulas inert. */
export function csvRow(values: (string | number)[]) {
  return (
    values
      .map((value) => {
        if (typeof value === "number") return String(value);
        const prefix = /^\s*[=+@-]/.test(value) ? "'" : "";
        return '"' + prefix + value.replaceAll('"', '""') + '"';
      })
      .join(",") + "\r\n"
  );
}
