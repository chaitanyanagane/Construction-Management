import { expect, it } from "vitest";
import { generateInvoicePDF } from "./invoiceGenerator";
import { mockInvoices, toInvoicePreviewData } from "@/features/invoices/mockData";

it("renders an uploaded PNG and the selected non-GST heading", () => {
  const data = toInvoicePreviewData(mockInvoices[0]);
  const pdf = generateInvoicePDF({
    ...data,
    title: "Non-GST Bill",
    logo: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  }).output();
  expect(pdf).toContain("NON-GST BILL");
  expect(pdf).not.toContain("TAX INVOICE");
  expect(pdf.includes("/Subtype /Image")).toBe(true);
});
