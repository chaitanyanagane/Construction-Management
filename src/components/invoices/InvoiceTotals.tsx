import { formatCurrency } from "@/lib/utils";
import type { useNewInvoice } from "./useNewInvoice";

type Props = Pick<ReturnType<typeof useNewInvoice>, "previewTax" | "isPending" | "submitInvoice"> & {
  linked: boolean;
};

/** Linked loads must be issued directly to keep the challan and bill consistent. */
export function InvoiceTotals({ previewTax, isPending, submitInvoice, linked }: Props) {
  return (
    <div
      id="invoice-total"
      className="scroll-mt-32 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 text-xs h-fit lg:sticky lg:top-20"
    >
      <h2 className="font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-3">
        Tax &amp; Total Preview
      </h2>
      <div className="space-y-2 text-slate-700">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="font-semibold">{formatCurrency(previewTax.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>Taxable Value</span>
          <span className="font-semibold">{formatCurrency(previewTax.taxableValue)}</span>
        </div>
        {previewTax.igst > 0 ? (
          <div className="flex justify-between">
            <span>IGST (Inter-state)</span>
            <span className="font-semibold">{formatCurrency(previewTax.igst)}</span>
          </div>
        ) : (
          <>
            <div className="flex justify-between">
              <span>CGST</span>
              <span className="font-semibold">{formatCurrency(previewTax.cgst)}</span>
            </div>
            <div className="flex justify-between">
              <span>SGST</span>
              <span className="font-semibold">{formatCurrency(previewTax.sgst)}</span>
            </div>
          </>
        )}
        <div className="flex justify-between">
          <span>Round Off</span>
          <span>{previewTax.roundOff.toFixed(2)}</span>
        </div>
        <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-extrabold text-slate-900">
          <span>Grand Total</span>
          <span className="text-blue-700">{formatCurrency(previewTax.grandTotal)}</span>
        </div>
      </div>

      <div className="space-y-2 pt-2">
        <button
          type="button"
          disabled={isPending}
          onClick={() => submitInvoice("ISSUED")}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
        >
          {isPending ? "Issuing Invoice..." : "Issue Official Invoice"}
        </button>
        <button
          type="button"
          hidden={linked}
          disabled={isPending}
          onClick={() => submitInvoice("DRAFT")}
          className="w-full rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Save as Draft
        </button>
      </div>
    </div>
  );
}
