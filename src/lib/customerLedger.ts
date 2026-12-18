import { roundCurrency } from "@/lib/tax/engine";

interface LedgerInvoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: Date;
  status: string;
  total: unknown;
  payments: {
    amount: unknown;
    paidAt: Date;
    method: string;
    referenceNumber: string | null;
    isReversed: boolean;
    reversedAt: Date | null;
    reversalReason: string | null;
  }[];
}

/** Reconstruct posted account movements, keeping reversed receipts visible for reconciliation. */
export function customerLedger(invoices: LedgerInvoice[]) {
  const events = invoices.flatMap((inv) => {
    if (["CANCELLED", "DRAFT"].includes(inv.status)) return [];
    const base = { invoiceId: inv.id, number: inv.invoiceNumber };
    const rows = [
      { ...base, type: "Invoice", date: inv.invoiceDate, debit: Number(inv.total), credit: 0, detail: "" },
    ];
    for (const p of inv.payments) {
      rows.push({
        ...base,
        type: "Receipt",
        date: p.paidAt,
        debit: 0,
        credit: Number(p.amount),
        detail: [p.method, p.referenceNumber].filter(Boolean).join(" · "),
      });
      if (p.isReversed)
        rows.push({
          ...base,
          type: "Reversal",
          date: p.reversedAt ?? p.paidAt,
          debit: Number(p.amount),
          credit: 0,
          detail: p.reversalReason ?? "",
        });
    }
    return rows;
  });
  events.sort((a, b) => a.date.getTime() - b.date.getTime());
  let balance = 0,
    billed = 0;
  const entries = events.map((row) => {
    balance = roundCurrency(balance + row.debit - row.credit);
    if (row.type === "Invoice") billed = roundCurrency(billed + row.debit);
    return { ...row, date: row.date.toISOString(), balance };
  });
  return { entries, billed, received: roundCurrency(billed - balance), balance };
}
