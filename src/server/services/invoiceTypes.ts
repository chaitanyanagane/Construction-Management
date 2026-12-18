import type { InvoiceStatus, InvoiceType } from "@prisma/client";
export interface CreateInvoiceItemRequest {
  materialId?: string | null;
  description?: string;
  quantity: number;
  unit?: string;
  rateOverride?: number;
  expectedRate?: number;

  discount: number;
  taxRate?: number;
}

export interface CreateInvoiceRequest {
  tripId?: string;
  customerId: string;
  invoiceDate: Date;
  rateDate?: Date;
  invoiceType: InvoiceType;
  status?: "DRAFT" | "ISSUED";
  notes?: string;
  idempotencyKey?: string;
  items: CreateInvoiceItemRequest[];
}

export interface CreatedInvoiceSummary {
  id: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  total: number;
  balanceDue: number;
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
}
