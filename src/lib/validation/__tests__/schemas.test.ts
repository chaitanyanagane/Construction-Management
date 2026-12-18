import { describe, expect, it } from "vitest";
import {
  customerSchema,
  dieselEntrySchema,
  materialSchema,
  recordPaymentSchema,
  reversePaymentSchema,
} from "../schemas";

describe("Server-side Zod Validation Schemas", () => {
  it("validates Indian GSTIN and 10-digit phone numbers on customers", () => {
    const valid = customerSchema.safeParse({
      name: "Patil Infra Pvt Ltd",
      phone: "9822012345",
      gstin: "27AAACP1234F1Z5",
      billingAddress: "Plot 12, Industrial Estate, Pune",
      stateCode: "27",
    });
    expect(valid.success).toBe(true);

    const invalidGstin = customerSchema.safeParse({
      name: "Patil Infra Pvt Ltd",
      phone: "9822012345",
      gstin: "INVALID-GST",
      billingAddress: "Plot 12, Industrial Estate, Pune",
    });
    expect(invalidGstin.success).toBe(false);

    const invalidPhone = customerSchema.safeParse({
      name: "Patil Infra Pvt Ltd",
      phone: "12345",
      billingAddress: "Plot 12, Industrial Estate, Pune",
    });
    expect(invalidPhone.success).toBe(false);
  });

  it("rejects non-positive material initial rates and negative diesel litres", () => {
    expect(
      materialSchema.safeParse({
        name: "20mm Basalt",
        code: "20MM",
        unit: "Brass",
        defaultTaxRate: 5,
        initialRate: 0,
      }).success
    ).toBe(false);

    expect(
      dieselEntrySchema.safeParse({
        litres: -10,
        ratePerLitre: 90,
        entryType: "FUEL_ISSUED_VEHICLE",
      }).success
    ).toBe(false);
  });

  it("requires audit reason on payment reversals and positive payment amount", () => {
    expect(
      recordPaymentSchema.safeParse({
        invoiceId: "550e8400-e29b-41d4-a716-446655440000",
        amount: -500,
        method: "CASH",
      }).success
    ).toBe(false);

    expect(
      reversePaymentSchema.safeParse({
        paymentId: "550e8400-e29b-41d4-a716-446655440000",
        reversalReason: "no",
      }).success
    ).toBe(false);

    expect(
      reversePaymentSchema.safeParse({
        paymentId: "550e8400-e29b-41d4-a716-446655440000",
        reversalReason: "Cheque dishonoured by bank",
      }).success
    ).toBe(true);
  });
});
