import { invoiceName, invoiceTitle } from "@/lib/pdf/preview";
import type { InvoiceDetailDTO } from "@/server/actions/invoices";
import { CompanyLogo } from "./CompanyLogo";
import { formatCurrency, formatDate } from "@/lib/utils";

/** Present the posted invoice and its current settlement totals. */
export function InvoiceSheet({ invoice }: { invoice: InvoiceDetailDTO }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6 text-xs">
      <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <CompanyLogo src={invoice.organization.logoUrl} />
          <h2 className="text-lg font-extrabold text-slate-900">{invoiceName(invoice.organization.name)}</h2>
          <p className="text-slate-600 mt-1">{invoice.organization.address}</p>
          <p className="text-slate-600">
            GSTIN: <span className="font-mono font-bold">{invoice.supplierGstinSnapshot || "N/A"}</span>
          </p>
        </div>
        <div className="sm:text-right space-y-1">
          <div className="hidden print:block">
            <InvoiceHeading invoice={invoice} />
          </div>
          <div className="font-bold uppercase tracking-wider text-blue-700">
            {invoiceTitle(invoice.invoiceType)}
          </div>
          <div className="font-bold text-slate-900">Bill To: {invoice.customerName}</div>
          <div className="text-slate-600">{invoice.customerAddress}</div>
          {invoice.customerGstinSnapshot && (
            <div className="font-mono text-slate-700">GSTIN: {invoice.customerGstinSnapshot}</div>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
              <th className="py-2.5 px-3">Item Description</th>
              <th className="py-2.5 px-3 text-right">Qty</th>
              <th className="py-2.5 px-3 text-right">Rate</th>
              <th className="py-2.5 px-3 text-right">GST %</th>
              <th className="py-2.5 px-3 text-right">Taxable</th>
              <th className="py-2.5 px-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoice.items.map((item) => (
              <tr key={item.id}>
                <td className="py-2.5 px-3 font-semibold text-slate-900">{item.descriptionSnapshot}</td>
                <td className="py-2.5 px-3 text-right">
                  {item.quantity} {item.unit}
                </td>
                <td className="py-2.5 px-3 text-right">{formatCurrency(item.rateSnapshot)}</td>
                <td className="py-2.5 px-3 text-right">
                  {invoice.invoiceType === "TAX_INVOICE" ? item.taxRate : 0}%
                </td>
                <td className="py-2.5 px-3 text-right">{formatCurrency(item.taxableValue)}</td>
                <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                  {formatCurrency(item.lineTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col sm:flex-row justify-between gap-6 border-t border-slate-200 pt-4">
        <div className="text-slate-600">
          {invoice.notes && (
            <div>
              <span className="font-bold text-slate-800">Notes: </span>
              {invoice.notes}
            </div>
          )}
        </div>
        <div className="w-full sm:w-72 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-600">Taxable Value</span>
            <span className="font-semibold">{formatCurrency(invoice.taxableValue)}</span>
          </div>
          {invoice.igst > 0 ? (
            <div className="flex justify-between">
              <span className="text-slate-600">IGST</span>
              <span>{formatCurrency(invoice.igst)}</span>
            </div>
          ) : (
            <>
              <div className="flex justify-between">
                <span className="text-slate-600">CGST</span>
                <span>{formatCurrency(invoice.cgst)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">SGST</span>
                <span>{formatCurrency(invoice.sgst)}</span>
              </div>
            </>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
            <span>Invoice Total</span>
            <span>{formatCurrency(invoice.total)}</span>
          </div>
          <div className="flex justify-between text-emerald-700 font-semibold">
            <span>Paid Amount</span>
            <span>{formatCurrency(invoice.paidAmount)}</span>
          </div>
          <div className="flex justify-between text-rose-700 font-bold">
            <span>Balance Due</span>
            <span>{formatCurrency(invoice.balanceDue)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Keep the document number, date and status visible in print. */
export function InvoiceHeading({ invoice }: { invoice: InvoiceDetailDTO }) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <h1 className="text-xl font-bold text-slate-900">#{invoice.invoiceNumber}</h1>
        <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
          {invoice.status}
        </span>
      </div>
      <p className="text-xs text-slate-500">
        {formatDate(invoice.invoiceDate)} • {invoice.customerName}
      </p>
    </div>
  );
}
