import type { InvoiceDetailDTO } from "@/server/actions/invoices";
import type { InvoicePreviewData } from "@/components/invoices/InvoicePreviewModal";

/** Share one invoice document across all preview and download entry points. */
export function detailToPreview(inv: InvoiceDetailDTO): InvoicePreviewData {
  return {
    businessName: inv.organization.name,
    logo: inv.organization.logoUrl,
    title: inv.invoiceType === "TAX_INVOICE" ? "Tax Invoice" : "Non-GST Bill",
    businessAddress: inv.organization.address || "",
    businessGSTIN: inv.supplierGstinSnapshot || inv.organization.gstin || "",
    businessPhone: inv.organization.phone || "",
    invoiceNumber: inv.invoiceNumber,
    invoiceDate: inv.invoiceDate,
    customerName: inv.customerName,
    customerAddress: inv.customerAddress,
    customerGSTIN: inv.customerGstinSnapshot || undefined,
    placeOfSupply: inv.placeOfSupply,
    items: inv.items.map((item) => ({
      id: item.id,
      description: item.descriptionSnapshot,
      quantity: item.quantity,
      unit: item.unit,
      rate: item.rateSnapshot,
      taxRate: inv.invoiceType === "TAX_INVOICE" ? item.taxRate : 0,
      taxableValue: item.taxableValue,
      taxAmount: item.taxAmount,
      total: item.lineTotal,
    })),
    subtotal: inv.taxableValue,
    cgst: inv.cgst,
    sgst: inv.sgst,
    igst: inv.igst,
    roundOff: inv.roundOff,
    total: inv.total,
    status: inv.status,
  };
}
