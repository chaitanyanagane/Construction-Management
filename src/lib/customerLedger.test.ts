import { expect, it } from "vitest";
import { customerLedger } from "./customerLedger";

const receipt = {
  amount: "300.25",
  paidAt: new Date("2026-12-03"),
  method: "UPI",
  referenceNumber: "123",
  isReversed: true,
  reversedAt: new Date("2026-12-05"),
  reversalReason: "Correction",
};
const invoice = {
  id: "one",
  invoiceNumber: "A1",
  invoiceDate: new Date("2026-12-01"),
  total: "500.25",
  status: "PARTIAL",
  payments: [receipt, { ...receipt, amount: 100, paidAt: new Date("2026-12-06"), isReversed: false }],
};

it("interleaves invoice, payment and reversal dates while retaining exact running balances", () => {
  const ledger = customerLedger([
    { ...invoice, id: "two", invoiceDate: new Date("2026-12-04"), total: 25, payments: [] },
    invoice,
  ]);
  expect(ledger.entries.map((e) => e.balance)).toEqual([500.25, 200, 225, 525.25, 425.25]);
  expect(ledger.received).toBe(100);
  expect(ledger.billed).toBe(525.25);
  expect(ledger.entries[3].detail).toBe("Correction");
});

it("excludes drafts and cancellations and returns zero for an empty ledger", () => {
  expect(customerLedger(["DRAFT", "CANCELLED"].map((status) => ({ ...invoice, status })))).toEqual({
    entries: [],
    received: 0,
    billed: 0,
    balance: 0,
  });
});
