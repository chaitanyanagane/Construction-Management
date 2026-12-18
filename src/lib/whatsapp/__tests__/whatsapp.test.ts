import { describe, it, expect } from "vitest";
import {
  sanitizeWhatsAppNumber,
  generateInvoiceWhatsAppUrl,
  generateRatesWhatsAppUrl,
  generatePaymentReminderWhatsAppUrl,
} from "@/lib/whatsapp";

describe("WhatsApp Integration Service", () => {
  it("sanitizes Indian phone numbers accurately", () => {
    expect(sanitizeWhatsAppNumber("9822012345")).toBe("919822012345");
    expect(sanitizeWhatsAppNumber("+91 98220 12345")).toBe("919822012345");
    expect(sanitizeWhatsAppNumber("919822012345")).toBe("919822012345");
    expect(sanitizeWhatsAppNumber("invalid")).toBeNull();
  });

  it("generates valid invoice click-to-chat URL with safe encoding", () => {
    const res = generateInvoiceWhatsAppUrl({
      phone: "9822012345",
      customerName: "Patil Infrastructure",
      invoiceNumber: "INV-2026-091",
      totalAmount: 17640,
      businessName: "Salunkhe Stone Crusher",
    });

    expect(res).not.toBeNull();
    expect(res?.url).toContain("https://wa.me/919822012345?text=");
    expect(res?.url).toContain("INV-2026-091");
    expect(res?.previewText).toContain("Patil Infrastructure");
    expect(res?.previewText).not.toContain("Tax");
  });

  it("generates formatted rate card share text", () => {
    const res = generateRatesWhatsAppUrl({
      phone: "9822012345",
      businessName: "Salunkhe Stone Crusher",
      rates: [
        { name: "10mm Aggregate", rate: 2400, unit: "Brass" },
        { name: "20mm Aggregate", rate: 2200, unit: "Brass" },
      ],
    });

    expect(res).not.toBeNull();
    expect(res?.previewText).toContain("10mm Aggregate: *₹2,400/Brass*");
    expect(res?.previewText).toContain("20mm Aggregate: *₹2,200/Brass*");
  });

  it("generates formatted payment reminder URL", () => {
    const res = generatePaymentReminderWhatsAppUrl({
      phone: "9822012345",
      customerName: "Shinde Developers",
      outstandingBalance: 124500,
      businessName: "Salunkhe Stone Crusher",
    });

    expect(res).not.toBeNull();
    expect(res?.url).toContain("https://wa.me/919822012345?text=");
    expect(res?.previewText).toContain("Shinde Developers");
    expect(res?.previewText).toContain("1,24,500");
  });
});
