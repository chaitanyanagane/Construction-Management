import { InvoicePreviewData } from "@/components/invoices/InvoicePreviewModal";

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerGSTIN?: string;
  placeOfSupply: string;
  materialSummary: string;
  quantity: number;
  unit: string;
  rate: number;
  taxRate: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  paidAmount: number;
  balanceDue: number;
  date: string;
  status: "ISSUED" | "PAID" | "PARTIAL" | "DRAFT" | "CANCELLED";
}

export const mockInvoices: InvoiceRecord[] = [
  {
    id: "inv-101",
    invoiceNumber: "INV-2026-089",
    customerId: "cust-1",
    customerName: "Patil Road Infrastructure Ltd",
    customerPhone: "9822011223",
    customerAddress: "Site Office, Khandala Bypass Section, Satara",
    customerGSTIN: "27AAACP9981K1Z2",
    placeOfSupply: "27 - Maharashtra",
    materialSummary: "20mm Basalt Aggregate",
    quantity: 4.5,
    unit: "Brass",
    rate: 2200,
    taxRate: 5,
    taxableValue: 9900,
    cgst: 247.5,
    sgst: 247.5,
    igst: 0,
    total: 10395,
    paidAmount: 10395,
    balanceDue: 0,
    date: "2026-12-06T09:15:00+05:30",
    status: "PAID",
  },
  {
    id: "inv-102",
    invoiceNumber: "INV-2026-090",
    customerId: "cust-2",
    customerName: "Shinde Developers & Builders",
    customerPhone: "9823144556",
    customerAddress: "Opp. City Mall, Karad Road, Satara",
    customerGSTIN: "27AAYCS3412B1Z8",
    placeOfSupply: "27 - Maharashtra",
    materialSummary: "M-Sand (Manufactured Sand)",
    quantity: 6.0,
    unit: "Brass",
    rate: 2800,
    taxRate: 5,
    taxableValue: 16800,
    cgst: 420,
    sgst: 420,
    igst: 0,
    total: 17640,
    paidAmount: 10000,
    balanceDue: 7640,
    date: "2026-12-06T10:30:00+05:30",
    status: "PARTIAL",
  },
  {
    id: "inv-103",
    invoiceNumber: "INV-2026-091",
    customerId: "cust-3",
    customerName: "National Highway Project PKG-4",
    customerPhone: "9422077889",
    customerAddress: "NHAI Project Camp, Shirwal",
    customerGSTIN: "27AAACN5541P1Z9",
    placeOfSupply: "27 - Maharashtra",
    materialSummary: "GSB (Granular Sub Base)",
    quantity: 12.0,
    unit: "Brass",
    rate: 1400,
    taxRate: 5,
    taxableValue: 16800,
    cgst: 420,
    sgst: 420,
    igst: 0,
    total: 17640,
    paidAmount: 0,
    balanceDue: 17640,
    date: "2026-12-06T11:45:00+05:30",
    status: "ISSUED",
  },
];

/**
 * Converts an InvoiceRecord to the unified InvoicePreviewData payload used by PDF & Preview modal.
 */
export function toInvoicePreviewData(inv: InvoiceRecord): InvoicePreviewData {
  return {
    title: "Tax Invoice",
    logo: null,
    businessName: "Salunkhe Stone Crusher & M-Sand Plant",
    businessAddress: "Gat No. 142/B, Industrial Zone, Pune-Satara Road, Maharashtra - 415501",
    businessGSTIN: "27AABCS1429K1Z5",
    businessPhone: "+91 98220 12345",
    invoiceNumber: inv.invoiceNumber,
    invoiceDate: inv.date,
    customerName: inv.customerName,
    customerAddress: inv.customerAddress,
    customerGSTIN: inv.customerGSTIN,
    placeOfSupply: inv.placeOfSupply,
    items: [
      {
        id: `${inv.id}-item-1`,
        description: inv.materialSummary,
        quantity: inv.quantity,
        unit: inv.unit,
        rate: inv.rate,
        taxRate: inv.taxRate,
        taxableValue: inv.taxableValue,
        taxAmount: inv.cgst + inv.sgst + inv.igst,
        total: inv.total,
      },
    ],
    subtotal: inv.taxableValue,
    cgst: inv.cgst,
    sgst: inv.sgst,
    igst: inv.igst,
    roundOff: 0,
    total: inv.total,
    status: inv.status,
  };
}
