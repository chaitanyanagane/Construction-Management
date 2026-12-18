"use client";

import { useLedger } from "@/components/shared/useLedger";
import { PAGE_SIZE, type LedgerProps } from "@/lib/ledger";
import React, { useState } from "react";
import { recordPaymentAction, reversePaymentAction, type PaymentDTO } from "@/server/actions/payments";
import type { InvoiceListItemDTO } from "@/server/actions/invoices";

export interface PaymentsClientProps extends LedgerProps {
  initialPayments: PaymentDTO[];
  openInvoices: InvoiceListItemDTO[];
}

/**
 * Customer payment ledger with invoice allocation, duplicate prevention,
 * pagination, and audited payment reversals.
 */
export function usePayments({
  page,
  total,
  filter,
  searchText,
  initialPayments,
  openInvoices,
}: PaymentsClientProps) {
  const payments = initialPayments;
  const invoices = openInvoices;
  const { setPage, refresh } = useLedger(filter, searchText);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(openInvoices[0]?.id ?? "");
  const [amount, setAmount] = useState(openInvoices[0]?.balanceDue ?? 0);
  const [method, setMethod] = useState<"CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE">("UPI");
  const [refNo, setRefNo] = useState("");
  const [reverseTarget, setReverseTarget] = useState<PaymentDTO | null>(null);
  const [reversalReason, setReversalReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const handleInvoiceChange = (invId: string) => {
    setSelectedInvoiceId(invId);
    const inv = invoices.find((i) => i.id === invId);
    if (inv) setAmount(inv.balanceDue);
  };

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    const res = await recordPaymentAction({
      invoiceId: selectedInvoiceId,
      amount,
      method,
      referenceNumber: refNo || undefined,
      idempotencyKey: `pay-${selectedInvoiceId}-${Date.now()}`,
    });

    setIsPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    refresh();
    setShowAddModal(false);
    setRefNo("");
  };

  const handleReverse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reverseTarget) return;
    setError(null);
    setIsPending(true);

    const res = await reversePaymentAction({
      paymentId: reverseTarget.id,
      reversalReason,
    });

    setIsPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    refresh();
    setReverseTarget(null);
    setReversalReason("");
  };

  return {
    payments,
    invoices,
    setPage,
    showAddModal,
    setShowAddModal,
    selectedInvoiceId,
    amount,
    setAmount,
    method,
    setMethod,
    refNo,
    setRefNo,
    reverseTarget,
    setReverseTarget,
    reversalReason,
    setReversalReason,
    error,
    setError,
    isPending,
    handleInvoiceChange,
    handleRecord,
    handleReverse,
    page,
    total,
    PAGE_SIZE,
  };
}
