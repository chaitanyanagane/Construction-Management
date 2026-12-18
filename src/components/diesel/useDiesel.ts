"use client";

import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import { useLedger } from "@/components/shared/useLedger";
import { PAGE_SIZE, type LedgerProps } from "@/lib/ledger";
import React, { useState } from "react";
import { recordDieselEntryAction, type DieselEntryDTO } from "@/server/actions/diesel";
import type { DieselSummaryMetrics } from "@/server/services/dieselService";
import type { VehicleDTO } from "@/server/actions/vehicles";

export interface DieselClientProps extends LedgerProps {
  timezone?: string;
  initialEntries: DieselEntryDTO[];
  initialSummary: DieselSummaryMetrics;
  vehicles: VehicleDTO[];
  defaultRatePerLitre: number;
}

/**
 * Interactive Diesel Stock & Fuel Consumption Ledger avoiding purchase/issue double-counting.
 */
export function useDiesel({
  page,
  total,
  filter,
  searchText,
  timezone,
  initialEntries,
  initialSummary,
  vehicles,
  defaultRatePerLitre,
}: DieselClientProps) {
  const entries = initialEntries;
  const summary = initialSummary;
  const { setPage, refresh } = useLedger(filter, searchText);
  const [showAddModal, setShowAddModal] = useState(false);

  const [entryType, setEntryType] = useState<"FUEL_PURCHASE" | "FUEL_ISSUED_VEHICLE" | "FUEL_ISSUED_PLANT">(
    "FUEL_ISSUED_VEHICLE",
  );
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id ?? "");
  const [date, setDate] = useState(() => getDayBoundsInTimezone(timezone).dateLabel);
  const [litres, setLitres] = useState(0);
  const [ratePerLitre, setRatePerLitre] = useState(defaultRatePerLitre);
  const [odometer, setOdometer] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    const res = await recordDieselEntryAction({
      vehicleId: entryType === "FUEL_ISSUED_VEHICLE" ? vehicleId || null : null,
      date,
      litres,
      ratePerLitre,
      entryType,
      odometer: odometer ? Number(odometer) : null,
      notes: notes || undefined,
    });

    setIsPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    refresh();
    setLitres(0);
    setShowAddModal(false);
    setNotes("");
    setOdometer("");
  };

  return {
    entries,
    summary,
    setPage,
    showAddModal,
    setShowAddModal,
    entryType,
    setEntryType,
    vehicleId,
    setVehicleId,
    date,
    setDate,
    litres,
    setLitres,
    ratePerLitre,
    setRatePerLitre,
    notes,
    setNotes,
    error,
    setError,
    isPending,
    handleRecord,
    page,
    total,
    vehicles,
    PAGE_SIZE,
  };
}
