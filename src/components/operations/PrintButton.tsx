"use client";

/** Print the current document using the browser's printer or PDF destination. */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50 print:hidden"
    >
      Print / PDF
    </button>
  );
}
