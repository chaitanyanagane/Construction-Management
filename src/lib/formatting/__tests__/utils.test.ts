import { describe, it, expect } from "vitest";
import { formatCurrency, formatNumber } from "@/lib/utils";

describe("Formatting Utilities", () => {
  it("formats Indian Rupee currency correctly", () => {
    const formatted = formatCurrency(125000);
    // Should contain ₹ and 1,25,000
    expect(formatted).toContain("1,25,000");
  });

  it("handles string input and zeros gracefully", () => {
    expect(formatCurrency("0")).toContain("0.00");
    expect(formatCurrency("invalid")).toContain("0.00");
  });

  it("formats quantities with specified decimal places", () => {
    expect(formatNumber(12.556, 2)).toBe("12.56");
    expect(formatNumber(340, 0)).toBe("340");
  });
});
