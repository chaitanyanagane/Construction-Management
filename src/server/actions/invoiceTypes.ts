export interface InvoiceListItemDTO {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  materialSummary: string;
  totalQuantity: number;
  unitSummary: string;
  invoiceDate: string;
  invoiceType: "TAX_INVOICE" | "NON_GST_BILL";
  status: "DRAFT" | "ISSUED" | "PARTIAL" | "PAID" | "CANCELLED";
  total: number;
  paidAmount: number;
  balanceDue: number;
}

export interface InvoiceDetailDTO extends InvoiceListItemDTO {
  placeOfSupply: string;
  supplierGstinSnapshot: string;
  customerGstinSnapshot: string | null;
  customerPhone: string;
  customerAddress: string;
  organization: {
    name: string;
    address: string | null;
    phone: string | null;
    gstin: string | null;
    logoUrl: string | null;
  };
  subtotal: number;
  discountTotal: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  roundOff: number;
  notes: string | null;
  items: Array<{
    id: string;
    descriptionSnapshot: string;
    quantity: number;
    unit: string;
    rateSnapshot: number;
    discount: number;
    taxRate: number;
    taxableValue: number;
    taxAmount: number;
    lineTotal: number;
  }>;
  payments: Array<{
    id: string;
    amount: number;
    method: string;
    referenceNumber: string | null;
    paidAt: string;
    isReversed: boolean;
    reversalReason: string | null;
  }>;
}
