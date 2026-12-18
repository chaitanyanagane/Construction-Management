"use client";

import React, { useState } from "react";
import { Save, CheckCircle2, Upload, Trash2, Building2 } from "lucide-react";
import { compressLogoImage } from "@/lib/utils/imageCompression";
import {
  updateOrgSettingsAction,
  type OrgSettingsDTO,
} from "@/server/actions/settings";

interface SettingsClientProps {
  initialSettings: OrgSettingsDTO;
}

/**
 * Organization branding, logo upload, GSTIN, invoice series, and timezone settings form.
 */
export function SettingsClient({ initialSettings }: SettingsClientProps) {
  const [form, setForm] = useState<OrgSettingsDTO>(initialSettings);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const handleLogoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    try {
      const compressedDataUrl = await compressLogoImage(file);
      setForm((prev) => ({ ...prev, logoUrl: compressedDataUrl }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to process logo image."
      );
    } finally {
      e.target.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    setIsPending(true);

    const res = await updateOrgSettingsAction({
      name: form.name,
      logoUrl: form.logoUrl || null,
      address: form.address,
      phone: form.phone,
      email: form.email,
      gstin: form.gstin,
      stateCode: form.stateCode,
      timezone: form.timezone,
      currency: form.currency,
      invoicePrefix: form.invoicePrefix,
      defaultDieselRate: form.defaultDieselRate,
    });

    setIsPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    setForm(res.data);
    setSavedMsg("Organization settings updated successfully.");
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Business Identity &amp; GST Settings
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure company name, plant logo, GSTIN, address, invoice series prefix, and fuel defaults.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>{savedMsg}</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5 text-xs"
      >
        {/* Business Logo */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-slate-100 pb-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {form.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.logoUrl}
                alt="Organization logo preview"
                className="h-full w-full object-contain"
              />
            ) : (
              <Building2 className="h-7 w-7 text-slate-400" />
            )}
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-800">
              Company Logo (Invoices &amp; Branding)
            </div>
            <p className="text-[11px] text-slate-500">
              PNG, JPEG, or WebP up to 5 MB. Automatically resized and compressed for fast invoices.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Logo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoFileChange}
                  className="hidden"
                />
              </label>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, logoUrl: null }))}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">
              Business Legal Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              GSTIN (15 Characters)
            </label>
            <input
              type="text"
              required
              maxLength={15}
              value={form.gstin}
              onChange={(e) =>
                setForm({ ...form, gstin: e.target.value.toUpperCase() })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              State Code (GST)
            </label>
            <input
              type="text"
              required
              maxLength={2}
              value={form.stateCode}
              onChange={(e) => setForm({ ...form, stateCode: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Contact Phone
            </label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Business Email
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">
              Plant &amp; Billing Address
            </label>
            <textarea
              required
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Invoice Series Prefix
            </label>
            <input
              type="text"
              required
              maxLength={10}
              value={form.invoicePrefix}
              onChange={(e) =>
                setForm({
                  ...form,
                  invoicePrefix: e.target.value.toUpperCase(),
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Default Diesel Rate (₹/L)
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={form.defaultDieselRate}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultDieselRate: Number(e.target.value),
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{isPending ? "Saving..." : "Save Business Settings"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
