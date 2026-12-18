export interface TaxCalculationItemInput {
  quantity: number;
  rate: number;
  discount?: number;
  taxRatePercent: number; // e.g. 5 for 5% GST
}

export interface TaxCalculationItemOutput {
  quantity: number;
  rate: number;
  discount: number;
  taxableValue: number;
  taxRatePercent: number;
  taxAmount: number;
  total: number;
}

export interface InvoiceTaxCalculationInput {
  items: TaxCalculationItemInput[];
  isGstInvoice: boolean;
  supplierStateCode: string; // e.g. "27" (Maharashtra)
  placeOfSupplyStateCode: string; // e.g. "27"
}

export interface InvoiceTaxCalculationOutput {
  items: TaxCalculationItemOutput[];
  subtotal: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
  roundOff: number;
  grandTotal: number;
}

/**
 * Rounds a number to exactly 2 decimal places using standard financial round-half-up.
 */
export function roundCurrency(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Dedicated Tax Engine for Stone Crusher Operations.
 * Handles intra-state CGST+SGST vs inter-state IGST, item-level discounts,
 * and final invoice round-off.
 */
export function calculateInvoiceTaxes(
  input: InvoiceTaxCalculationInput
): InvoiceTaxCalculationOutput {
  const isInterState = input.supplierStateCode !== input.placeOfSupplyStateCode;

  let totalTaxable = 0;
  let totalTax = 0;

  const processedItems: TaxCalculationItemOutput[] = input.items.map((item) => {
    const gross = roundCurrency(item.quantity * item.rate);
    const discount = roundCurrency(item.discount || 0);
    const taxableValue = Math.max(0, roundCurrency(gross - discount));

    let taxAmount = 0;
    if (input.isGstInvoice && item.taxRatePercent > 0) {
      taxAmount = roundCurrency((taxableValue * item.taxRatePercent) / 100);
    }

    const itemTotal = roundCurrency(taxableValue + taxAmount);

    totalTaxable += taxableValue;
    totalTax += taxAmount;

    return {
      quantity: item.quantity,
      rate: item.rate,
      discount,
      taxableValue,
      taxRatePercent: input.isGstInvoice ? item.taxRatePercent : 0,
      taxAmount,
      total: itemTotal,
    };
  });

  totalTaxable = roundCurrency(totalTaxable);
  totalTax = roundCurrency(totalTax);

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (input.isGstInvoice && totalTax > 0) {
    if (isInterState) {
      igst = totalTax;
    } else {
      cgst = roundCurrency(totalTax / 2);
      sgst = roundCurrency(totalTax - cgst); // Prevents 1-paise split mismatch
    }
  }

  const rawGrandTotal = roundCurrency(totalTaxable + cgst + sgst + igst);
  const roundedGrandTotal = Math.round(rawGrandTotal);
  const roundOff = roundCurrency(roundedGrandTotal - rawGrandTotal);

  return {
    items: processedItems,
    subtotal: totalTaxable,
    taxableValue: totalTaxable,
    cgst,
    sgst,
    igst,
    totalTax,
    roundOff,
    grandTotal: roundedGrandTotal,
  };
}
