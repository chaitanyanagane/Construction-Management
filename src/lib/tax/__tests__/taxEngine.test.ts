import { describe, it, expect } from "vitest";
import { calculateInvoiceTaxes } from "@/lib/tax/engine";

describe("Tax & GST Calculation Engine", () => {
  it("calculates intra-state supply with equal CGST and SGST", () => {
    const result = calculateInvoiceTaxes({
      items: [
        {
          quantity: 4.5, // 4.5 Brass
          rate: 2200,   // ₹2200/Brass
          discount: 0,
          taxRatePercent: 5, // 5% GST
        },
      ],
      isGstInvoice: true,
      supplierStateCode: "27", // Maharashtra
      placeOfSupplyStateCode: "27", // Maharashtra (Intra-state)
    });

    expect(result.taxableValue).toBe(9900); // 4.5 * 2200
    expect(result.totalTax).toBe(495); // 5% of 9900
    expect(result.cgst).toBe(247.5); // 2.5% CGST
    expect(result.sgst).toBe(247.5); // 2.5% SGST
    expect(result.igst).toBe(0);
    expect(result.grandTotal).toBe(10395);
  });

  it("calculates inter-state supply with 100% IGST", () => {
    const result = calculateInvoiceTaxes({
      items: [
        {
          quantity: 10,
          rate: 1500,
          discount: 0,
          taxRatePercent: 5,
        },
      ],
      isGstInvoice: true,
      supplierStateCode: "27", // Maharashtra
      placeOfSupplyStateCode: "29", // Karnataka (Inter-state)
    });

    expect(result.taxableValue).toBe(15000);
    expect(result.totalTax).toBe(750);
    expect(result.cgst).toBe(0);
    expect(result.sgst).toBe(0);
    expect(result.igst).toBe(750);
    expect(result.grandTotal).toBe(15750);
  });

  it("calculates non-GST bill with zero tax breakdown", () => {
    const result = calculateInvoiceTaxes({
      items: [
        {
          quantity: 5,
          rate: 2000,
          discount: 500,
          taxRatePercent: 5,
        },
      ],
      isGstInvoice: false,
      supplierStateCode: "27",
      placeOfSupplyStateCode: "27",
    });

    expect(result.taxableValue).toBe(9500); // (5*2000) - 500
    expect(result.totalTax).toBe(0);
    expect(result.cgst).toBe(0);
    expect(result.sgst).toBe(0);
    expect(result.igst).toBe(0);
    expect(result.grandTotal).toBe(9500);
  });

  it("applies accurate round-off to integer rupee totals", () => {
    const result = calculateInvoiceTaxes({
      items: [
        {
          quantity: 3.333,
          rate: 2400,
          taxRatePercent: 5,
        },
      ],
      isGstInvoice: true,
      supplierStateCode: "27",
      placeOfSupplyStateCode: "27",
    });

    expect(result.roundOff).toBeDefined();
    expect(Number.isInteger(result.grandTotal)).toBe(true);
  });
});
