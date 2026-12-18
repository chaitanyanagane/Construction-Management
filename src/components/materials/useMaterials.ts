"use client";

import React, { useState } from "react";
import {
  createMaterialAction,
  updateMaterialAction,
  toggleMaterialActiveAction,
  type MaterialDTO,
} from "@/server/actions/materials";

export interface MaterialsClientProps {
  canManage: boolean;
  owner: boolean;
  initialMaterials: MaterialDTO[];
}

const PAGE_SIZE = 15;

/**
 * Interactive Crusher Materials & Aggregates catalog with Create, Edit, Status Toggle, and Pagination.
 */
export function useMaterials({ initialMaterials }: MaterialsClientProps) {
  const [materials, setMaterials] = useState<MaterialDTO[]>(initialMaterials);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "DISABLED">("ACTIVE");
  const [page, setPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [unit, setUnit] = useState("Brass");
  const [rate, setRate] = useState(0);
  const [taxRate, setTaxRate] = useState(5);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const filtered = materials.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.code.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && m.isActive) ||
      (statusFilter === "DISABLED" && !m.isActive);
    return matchesSearch && matchesStatus;
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openAdd = () => {
    setEditingId(null);
    setName("");
    setCode("");
    setUnit("Brass");
    setRate(0);
    setTaxRate(5);
    setError(null);
    setShowModal(true);
  };

  const openEdit = (m: MaterialDTO) => {
    setEditingId(m.id);
    setName(m.name);
    setCode(m.code);
    setUnit(m.unit);
    setRate(m.currentRate);
    setTaxRate(m.defaultTaxRate);
    setError(null);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    if (editingId) {
      const result = await updateMaterialAction(editingId, {
        name,
        code,
        unit,
        defaultTaxRate: taxRate,
        initialRate: rate !== materials.find((m) => m.id === editingId)?.currentRate ? rate : undefined,
      });
      setIsPending(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMaterials(
        materials.map((m) =>
          m.id === editingId
            ? {
                ...m,
                name,
                code: code.toUpperCase(),
                unit,
                currentRate: rate,
                defaultTaxRate: taxRate,
              }
            : m,
        ),
      );
      setShowModal(false);
      return;
    }

    const result = await createMaterialAction({
      name,
      code,
      unit,
      description: "Crusher aggregate product",
      defaultTaxRate: taxRate,
      initialRate: rate,
    });

    setIsPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setMaterials([result.data, ...materials]);
    setShowModal(false);
  };

  const toggleStatus = async (id: string) => {
    setError(null);
    const result = await toggleMaterialActiveAction(id);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPage(1);
    setMaterials(materials.map((m) => (m.id === id ? { ...m, isActive: result.data.isActive } : m)));
  };

  return {
    materials,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    page,
    setPage,
    showModal,
    setShowModal,
    editingId,
    name,
    setName,
    code,
    setCode,
    unit,
    setUnit,
    rate,
    setRate,
    taxRate,
    setTaxRate,
    error,
    isPending,
    filtered,
    paged,
    openAdd,
    openEdit,
    handleSave,
    toggleStatus,
    PAGE_SIZE,
  };
}
