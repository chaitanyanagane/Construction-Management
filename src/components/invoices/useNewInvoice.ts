"use client";

import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import { agreedRate, type PriceChange, rateOnDay } from "@/lib/formatting/rates";
import type { RateHistoryEntryDTO } from "@/server/actions/rates";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { calculateInvoiceTaxes } from "@/lib/tax/engine";
import { createInvoiceAction } from "@/server/actions/invoices";
import type { CustomerDTO } from "@/server/actions/customers";
import type { MaterialDTO } from "@/server/actions/materials";

interface InvoiceFormItem {
  materialId: string;
  description: string;
  quantity: number;
  unit: string;
  rate: number;
  taxRate: number;
  discount: number;
}

export interface NewInvoiceClientProps {
  timezone?: string;
  initialCustomer?: string;
  changes: PriceChange[];
  trip?: {
    rate: number | null;
    id: string;
    number: string;
    quantity: number;
    materialId: string;
    registration: string;
  };
  history: RateHistoryEntryDTO[];
  canOverride: boolean;
  customers: CustomerDTO[];
  materials: MaterialDTO[];
  supplierStateCode: string;
}

/**
 * Multi-item GST / Non-GST invoice builder with client-side live preview
 * and authoritative server-side tax & sequence issuance.
 */
export function useNewInvoice({
  timezone,
  history,
  canOverride,
  customers: initialCustomers,
  initialCustomer,
  changes,
  trip,
  materials,
  supplierStateCode,
}: NewInvoiceClientProps) {
  const router = useRouter();
  const activeMaterials = useMemo(() => materials.filter((m) => m.isActive), [materials]);

  const [customers, setCustomers] = useState(() => initialCustomers.filter((c) => c.isActive));
  const [customerId, setCustomerId] = useState(customers.find((c) => c.id === initialCustomer)?.id ?? "");
  const addCustomer = (customer: CustomerDTO) => setCustomers((prev) => [customer, ...prev]);
  const [invoiceType, setInvoiceType] = useState<"TAX_INVOICE" | "NON_GST_BILL">("TAX_INVOICE");
  const [invoiceDate, setInvoiceDate] = useState(() => getDayBoundsInTimezone(timezone).dateLabel);
  const [notes, setNotes] = useState(trip ? trip.number + " · " + trip.registration : "");
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `inv-${Date.now()}`,
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const firstMat = trip ? activeMaterials.find((m) => m.id === trip.materialId) : activeMaterials[0];
  const price = (id: string, day = invoiceDate, customer = customerId) =>
    trip?.rate ?? agreedRate(changes, customer, id, day) ?? rateOnDay(history, id, day, timezone);
  const blankLine = (mat: MaterialDTO): InvoiceFormItem => ({
    materialId: mat.id,
    description: mat.name,
    unit: mat.unit,
    rate: price(mat.id),
    quantity: trip?.quantity ?? 0,
    taxRate: mat.defaultTaxRate,
    discount: 0,
  });
  const [items, setItems] = useState<InvoiceFormItem[]>(() => (firstMat ? [blankLine(firstMat)] : []));

  const selectedCustomer = customers.find((c) => c.id === customerId);
  const placeOfSupplyStateCode = selectedCustomer?.stateCode || supplierStateCode;

  const previewTax = useMemo(
    () =>
      calculateInvoiceTaxes({
        supplierStateCode,
        placeOfSupplyStateCode,
        isGstInvoice: invoiceType === "TAX_INVOICE",
        items: items.map((i) => ({
          quantity: i.quantity || 0,
          rate: i.rate || 0,
          discount: i.discount || 0,
          taxRatePercent: i.taxRate || 0,
        })),
      }),
    [items, invoiceType, supplierStateCode, placeOfSupplyStateCode],
  );

  const handleMaterialChange = (index: number, matId: string) => {
    const mat = activeMaterials.find((m) => m.id === matId);
    if (!mat) return;
    const next = [...items];
    next[index] = {
      ...next[index],
      materialId: mat.id,
      description: mat.name,
      unit: mat.unit,
      rate: price(mat.id),
      taxRate: mat.defaultTaxRate,
    };
    setItems(next);
  };

  const addItem = () => {
    if (!firstMat) return;
    setItems([...items, blankLine(firstMat)]);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  const submitInvoice = async (status: "DRAFT" | "ISSUED") => {
    setError(null);
    if (!customerId) {
      setError("Please select a customer account first.");
      return;
    }
    if (items.length === 0) {
      setError("Add at least one aggregate line item.");
      return;
    }

    if (!invoiceDate || items.some((i) => !price(i.materialId) || i.rate <= 0 || i.quantity <= 0)) {
      setError("Select a date with an active rate and enter a positive quantity and price for each line.");
      return;
    }
    const overrides = items.filter((i) => i.rate !== price(i.materialId));
    if (
      overrides.length &&
      (!canOverride ||
        !window.confirm(
          "Confirm custom prices?\n" +
            overrides.map((i) => i.description + " " + price(i.materialId) + " → " + i.rate).join("\n"),
        ))
    )
      return;
    setIsPending(true);
    const res = await createInvoiceAction({
      tripId: trip?.id,
      customerId,
      invoiceDate,
      invoiceType,
      placeOfSupply: `${placeOfSupplyStateCode} - Supply`,
      status,
      notes: notes || undefined,
      idempotencyKey,
      items: items.map((i) => ({ ...i, override: overrides.includes(i) })),
    });
    setIsPending(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    router.push(`/invoices/${res.data.id}`);
    router.refresh();
  };

  return {
    activeMaterials,
    customerId,
    setCustomerId: (id: string) => {
      setCustomerId(id);
      setItems((prev) => prev.map((i) => ({ ...i, rate: price(i.materialId, invoiceDate, id) })));
    },
    addCustomer,
    invoiceType,
    setInvoiceType,
    invoiceDate,
    setInvoiceDate,
    notes,
    setNotes,
    error,
    isPending,
    firstMat,
    price,
    items,
    setItems,
    previewTax,
    handleMaterialChange,
    addItem,
    removeItem,
    submitInvoice,
    customers,
    canOverride,
  };
}
