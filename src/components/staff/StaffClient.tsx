"use client";

import React, { useState } from "react";
import { Plus, Shield } from "lucide-react";
import {
  createStaffMemberAction,
  updateStaffMembershipAction,
  type StaffMemberDTO,
} from "@/server/actions/staff";
import type { Role } from "@/lib/permissions";

interface StaffClientProps {
  initialStaff: StaffMemberDTO[];
}

/**
 * Staff accounts & RBAC membership directory backed by Server Actions.
 */
export function StaffClient({ initialStaff }: StaffClientProps) {
  const [staff, setStaff] = useState<StaffMemberDTO[]>(initialStaff);
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("OPERATOR");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    const res = await createStaffMemberAction({
      name,
      email,
      role,
      temporaryPassword,
    });

    setIsPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    setStaff([...staff, res.data]);
    setShowAddModal(false);
    setName("");
    setEmail("");
    setTemporaryPassword("");
  };

  const toggleActive = async (member: StaffMemberDTO) => {
    setError(null);
    const res = await updateStaffMembershipAction(member.membershipId, {
      isActive: !member.isActive,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setStaff(
      staff.map((s) =>
        s.membershipId === member.membershipId
          ? { ...s, isActive: !member.isActive }
          : s
      )
    );
  };

  const changeRole = async (member: StaffMemberDTO, nextRole: Role) => {
    setError(null);
    const res = await updateStaffMembershipAction(member.membershipId, {
      role: nextRole,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setStaff(
      staff.map((s) =>
        s.membershipId === member.membershipId ? { ...s, role: nextRole } : s
      )
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Staff Accounts &amp; Role Access Control
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Assign plant operators, accountants, and managers with server-enforced permissions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setShowAddModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          <span>Add Staff Account</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Work Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {staff.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No staff memberships loaded.
                  </td>
                </tr>
              ) : (
                staff.map((m) => (
                  <tr key={m.membershipId} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                      <Shield className="h-3.5 w-3.5 text-blue-600" />
                      <span>{m.name}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{m.email}</td>
                    <td className="py-3 px-4">
                      <select
                        value={m.role}
                        onChange={(e) =>
                          changeRole(m, e.target.value as Role)
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                      >
                        <option value="OWNER">OWNER</option>
                        <option value="MANAGER">MANAGER</option>
                        <option value="ACCOUNTANT">ACCOUNTANT</option>
                        <option value="OPERATOR">OPERATOR</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          m.isActive
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-600 border border-slate-300"
                        }`}
                      >
                        {m.isActive ? "ACTIVE" : "DISABLED"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleActive(m)}
                        className="font-semibold text-blue-600 hover:text-blue-800"
                      >
                        {m.isActive ? "Suspend" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleAdd}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <h2 className="text-sm font-bold text-slate-900">
              Create Staff Account
            </h2>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Rajesh Kulkarni"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Work Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rajesh@company.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="OPERATOR">OPERATOR (Diesel &amp; Fleet)</option>
                <option value="ACCOUNTANT">
                  ACCOUNTANT (Billing, Payments &amp; Reports)
                </option>
                <option value="MANAGER">
                  MANAGER (Materials, Rates &amp; Operations)
                </option>
                <option value="OWNER">OWNER (Full Access)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Temporary Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={temporaryPassword}
                onChange={(e) => setTemporaryPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-lg bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isPending ? "Saving..." : "Create Account"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
