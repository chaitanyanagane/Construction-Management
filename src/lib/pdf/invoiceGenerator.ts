import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatDate } from "@/lib/utils";
import { InvoicePreviewData } from "@/components/invoices/InvoicePreviewModal";

/**
 * Generates an official, printable Tax Invoice PDF matching commercial crusher standards.
 */
export function generateInvoicePDF(data: InvoicePreviewData): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  let left = 14;
  if (data.logo?.startsWith("data:image/")) {
    try {
      const image = doc.getImageProperties(data.logo);
      const scale = 16 / Math.max(image.width, image.height);
      doc.addImage(data.logo, image.fileType, 14, 15, image.width * scale, image.height * scale);
      left = 34;
    } catch {
      // Keep the document usable if a legacy logo cannot be decoded.
    }
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  const name = doc.splitTextToSize(data.businessName.toUpperCase(), 130 - left);
  doc.text(name, left, 20);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const address = doc.splitTextToSize(data.businessAddress, 130 - left);
  doc.text(address, left, 21 + name.length * 5);
  const bottom = Math.max(42, 25 + name.length * 5 + address.length * 4);
  doc.text("GSTIN: " + data.businessGSTIN + " | Phone: " + data.businessPhone, left, bottom - 3);

  // Right-aligned Invoice Title & Number
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(37, 99, 235); // Blue primary
  doc.text(data.title.toUpperCase(), 196, 20, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Invoice No: ${data.invoiceNumber}`, 196, 26, { align: "right" });
  doc.text(`Date: ${formatDate(data.invoiceDate)}`, 196, 31, { align: "right" });
  doc.text(`Place of Supply: ${data.placeOfSupply}`, 196, 36, { align: "right" });

  doc.setDrawColor(226, 232, 240);
  doc.line(14, bottom, 196, bottom);

  // Customer Section
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("BILLED TO / CUSTOMER DETAILS:", 14, bottom + 6);

  doc.setFontSize(10);
  doc.text(data.customerName, 14, bottom + 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  if (data.customerAddress) {
    doc.text(data.customerAddress, 14, bottom + 17);
  }
  if (data.customerGSTIN) {
    doc.text(`Customer GSTIN: ${data.customerGSTIN}`, 14, bottom + 22);
  }

  // Items Table
  const tableRows = data.items.map((it) => [
    it.description,
    `${it.quantity} ${it.unit}`,
    `INR ${it.rate.toFixed(2)}`,
    `INR ${it.taxableValue.toFixed(2)}`,
    `${it.taxRate}%`,
    `INR ${it.total.toFixed(2)}`,
  ]);

  autoTable(doc, {
    startY: bottom + 28,
    head: [["Material Description", "Quantity", "Rate", "Taxable Value", "GST %", "Total (INR)"]],
    body: tableRows,
    theme: "striped",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: "bold",
    },
    styles: {
      fontSize: 8,
      cellPadding: 3,
    },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "center" },
      5: { halign: "right" },
    },
  });

  // Totals Breakdown
  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 120;
  let currY = finalY + 8;
  if (currY > 245) {
    doc.addPage();
    currY = 20;
  }

  doc.setFontSize(9);
  doc.text("Subtotal (Taxable):", 140, currY);
  doc.text(`INR ${data.subtotal.toFixed(2)}`, 196, currY, { align: "right" });

  if (data.cgst > 0) {
    currY += 5;
    doc.text("CGST:", 140, currY);
    doc.text(`INR ${data.cgst.toFixed(2)}`, 196, currY, { align: "right" });
  }

  if (data.sgst > 0) {
    currY += 5;
    doc.text("SGST:", 140, currY);
    doc.text(`INR ${data.sgst.toFixed(2)}`, 196, currY, { align: "right" });
  }

  if (data.igst > 0) {
    currY += 5;
    doc.text("IGST:", 140, currY);
    doc.text(`INR ${data.igst.toFixed(2)}`, 196, currY, { align: "right" });
  }

  if (data.roundOff !== 0) {
    currY += 5;
    doc.text("Round Off:", 140, currY);
    doc.text(`INR ${data.roundOff.toFixed(2)}`, 196, currY, { align: "right" });
  }

  currY += 6;
  doc.setLineWidth(0.5);
  doc.line(140, currY - 2, 196, currY - 2);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Grand Total:", 140, currY + 2);
  doc.text(`INR ${data.total.toFixed(2)}`, 196, currY + 2, { align: "right" });

  // Footer declaration
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("Computer-generated " + data.title + " issued for crushing operations.", 14, 280);

  return doc;
}
