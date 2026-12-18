"use client";
import React, { useState, useRef, useEffect } from "react";
import { createCustomerAction, updateCustomerAction, type CustomerDTO } from "@/server/actions/customers";

/** Share account validation and creation between dispatch and the directory. */
export function CustomerDialog({
  customer,
  close,
  saved,
}: {
  customer?: CustomerDTO;
  close: () => void;
  saved: (c: CustomerDTO) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const editingId = customer?.id;
  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [gstin, setGstin] = useState(customer?.gstin ?? "");
  const [billingAddress, setBillingAddress] = useState(customer?.billingAddress ?? "");
  const [stateCode, setStateCode] = useState(customer?.stateCode ?? "27");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    const payload = {
      name,
      phone,
      email: email || undefined,
      gstin: gstin || undefined,
      billingAddress,
      stateCode,
    };

    if (customer) {
      const result = await updateCustomerAction(customer.id, payload);
      setIsPending(false);
      if (!result.ok) return setError(result.error);
      saved({ ...customer, ...payload, email: email || null, gstin: gstin.toUpperCase() || null });
    } else {
      const result = await createCustomerAction(payload);
      setIsPending(false);
      if (!result.ok) return setError(result.error);
      saved(result.data);
    }
    close();
  };
  return (
    <dialog
      ref={ref}
      aria-label="Customer account"
      onCancel={(e) => {
        e.preventDefault();
        if (!isPending) close();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[90dvh] rounded-2xl backdrop:bg-slate-900/60"
    >
      <form
        onSubmit={handleSave}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-3 text-xs"
      >
        {error && (
          <p role="alert" className="text-rose-700">
            {error}
          </p>
        )}
        <h2 className="text-sm font-bold text-slate-900">
          {editingId ? "Edit Customer Account" : "Add New Customer / Contractor"}
        </h2>
        <div>
          <label htmlFor="account-name" className="block font-semibold text-slate-700 mb-1">
            Business / Contractor Name
          </label>
          <input
            type="text"
            required
            id="account-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Patil Road Infrastructure"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="account-phone" className="block font-semibold text-slate-700 mb-1">
              Mobile Number
            </label>
            <input
              type="tel"
              required
              id="account-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9822012345"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="account-stateCode" className="block font-semibold text-slate-700 mb-1">
              State Code
            </label>
            <input
              type="text"
              maxLength={2}
              required
              id="account-stateCode"
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
              placeholder="27"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="account-gstin" className="block font-semibold text-slate-700 mb-1">
              GSTIN (Optional)
            </label>
            <input
              type="text"
              maxLength={15}
              id="account-gstin"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              placeholder="27AAACP1234F1Z5"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="account-email" className="block font-semibold text-slate-700 mb-1">
              Email (Optional)
            </label>
            <input
              type="email"
              id="account-email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="billing@patilinfra.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
            />
          </div>
        </div>
        <div>
          <label htmlFor="account-billingAddress" className="block font-semibold text-slate-700 mb-1">
            Billing Address
          </label>
          <textarea
            required
            rows={2}
            id="account-billingAddress"
            value={billingAddress}
            onChange={(e) => setBillingAddress(e.target.value)}
            placeholder="Plot 12, Industrial Estate, Pune"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => close()}
            className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {isPending ? "Saving..." : editingId ? "Save Changes" : "Create Customer"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
