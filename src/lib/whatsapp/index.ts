/**
 * WhatsApp Click-to-Chat Service for Stone Crusher Operations.
 */

/**
 * Sanitizes and validates a recipient phone number for WhatsApp.
 * Handles 10-digit Indian numbers, +91 prefixes, spaces, and hyphens.
 */
export function sanitizeWhatsAppNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");

  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits;
  }
  if (digits.length >= 10 && digits.length <= 15) {
    return digits;
  }
  return null;
}

/**
 * Generates an encoded WhatsApp share URL for an invoice.
 */
export function generateInvoiceWhatsAppUrl(params: {
  phone: string;
  customerName: string;
  invoiceNumber: string;
  totalAmount: number;
  businessName: string;
  pdfUrl?: string;
}): { url: string; previewText: string } | null {
  const validPhone = sanitizeWhatsAppNumber(params.phone);
  if (!validPhone) return null;

  const previewText = `*${params.businessName.toUpperCase()}*
Tax Invoice Generated
---------------------------------
Invoice No: *#${params.invoiceNumber}*
Customer: *${params.customerName}*
Total Amount: *₹${params.totalAmount.toLocaleString("en-IN")}*
---------------------------------
${params.pdfUrl ? `Download Invoice: ${params.pdfUrl}\n` : ""}Thank you for your business!`;

  const url = `https://wa.me/${validPhone}?text=${encodeURIComponent(previewText)}`;
  return { url, previewText };
}

/**
 * Generates an encoded WhatsApp share URL for current material rates.
 */
export function generateRatesWhatsAppUrl(params: {
  phone: string;
  businessName: string;
  rates: Array<{ name: string; rate: number; unit: string }>;
}): { url: string; previewText: string } | null {
  const validPhone = sanitizeWhatsAppNumber(params.phone);
  if (!validPhone) return null;

  let text = `*${params.businessName.toUpperCase()}*\n`;
  text += `*Updated Material Rate Card*\n`;
  text += `---------------------------------\n`;
  params.rates.forEach((r) => {
    text += `• ${r.name}: *₹${r.rate.toLocaleString("en-IN")}/${r.unit}*\n`;
  });
  text += `---------------------------------\n`;
  text += `Rates are ex-plant and subject to applicable GST.`;

  const url = `https://wa.me/${validPhone}?text=${encodeURIComponent(text)}`;
  return { url, previewText: text };
}

/**
 * Generates an encoded WhatsApp share URL for payment balance reminders.
 */
export function generatePaymentReminderWhatsAppUrl(params: {
  phone: string;
  customerName: string;
  outstandingBalance: number;
  businessName: string;
}): { url: string; previewText: string } | null {
  const validPhone = sanitizeWhatsAppNumber(params.phone);
  if (!validPhone) return null;

  const previewText = `*${params.businessName.toUpperCase()}*
Payment Balance Reminder
---------------------------------
Dear *${params.customerName}*,
This is a gentle reminder regarding your outstanding crusher ledger balance of *₹${params.outstandingBalance.toLocaleString("en-IN")}*.
Kindly clear the balance at your earliest convenience via NEFT/RTGS or UPI.
---------------------------------
Thank you!`;

  const url = `https://wa.me/${validPhone}?text=${encodeURIComponent(previewText)}`;
  return { url, previewText };
}
