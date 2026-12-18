import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { EntryForm } from "@/components/operations/EntryForm";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { hasPermission } from "@/lib/permissions";
import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import { ledgerPage, PAGE_SIZE, type LedgerPageProps } from "@/lib/ledger";
import { recordStock } from "@/server/actions/stock";
import { stockRegister } from "@/server/services/stock";

const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 });

/** Show lifetime physical stock by material, with dated production records. */
export default async function Production({ searchParams }: LedgerPageProps) {
  const s = await requirePageSession();
  if (!hasPermission(s.role, "materials:read")) notFound();
  const today = getDayBoundsInTimezone(s.timezone).dateLabel;
  const page = ledgerPage((await searchParams).page);
  const { materials, rows, history, count } = await stockRegister(s.organizationId, page);
  const active = materials.filter((m) => m.isActive);
  return (
    <AppShell orgName={s.orgName} userRole={s.role} userName={s.name}>
      <div className="space-y-5 text-sm">
        <h1 className="text-2xl font-bold">Production &amp; stock</h1>
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <h2 className="p-4 font-semibold">Stock on hand · All recorded activity</h2>
          <div className="divide-y divide-slate-100 md:hidden print:hidden">
            {rows.map((r) => (
              <details key={r.id + r.unit}>
                <summary className="cursor-pointer px-4 py-3">
                  <span
                    className={
                      r.remaining < 0
                        ? "float-right font-bold text-rose-800"
                        : "float-right font-bold text-teal-800"
                    }
                  >
                    {number.format(r.remaining)} {r.unit}
                  </span>
                  {r.name}
                  {!r.isActive ? " (disabled)" : ""}
                </summary>
                <dl className="bg-slate-50 px-4 py-3">
                  {Object.entries({
                    Opening: r.opening,
                    Manufactured: r.production,
                    Adjustments: r.adjustment,
                    Sold: r.sold,
                    "Unbilled loads": r.unbilled,
                  }).map(([label, value]) => (
                    <div className="flex justify-between py-1" key={label}>
                      <dt>{label}</dt>
                      <dd>{number.format(value)}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            ))}
          </div>
          <div className="hidden md:block print:block overflow-auto">
            <table className="w-full text-right tabular-nums whitespace-nowrap [&_td]:p-3 [&_th]:p-3">
              <thead className="bg-slate-100 text-xs text-slate-600">
                <tr>
                  <th className="text-left">Material</th>
                  <th>Unit</th>
                  <th>Opening</th>
                  <th>Manufactured</th>
                  <th>Adjustments</th>
                  <th>Sold</th>
                  <th>Unbilled loads</th>
                  <th>Remaining</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id + r.unit} className="border-b border-slate-100">
                    <td className="text-left font-medium">
                      {r.name}
                      {!r.isActive ? " (disabled)" : ""}
                    </td>
                    <td>{r.unit}</td>
                    {[r.opening, r.production, r.adjustment, r.sold, r.unbilled].map((q, i) => (
                      <td key={i}>{number.format(q)}</td>
                    ))}
                    <td
                      className={
                        r.remaining < 0
                          ? "bg-rose-50 font-bold text-rose-800"
                          : "bg-teal-50 font-bold text-teal-900"
                      }
                    >
                      {number.format(r.remaining)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!active.length && (
            <Link href="/materials" className="block p-4 text-blue-700">
              Add or enable materials →
            </Link>
          )}
          <p className="p-4 text-xs text-slate-600">
            Opening + manufactured + adjustments − issued sales − unbilled dispatches. Billing a challan moves
            it to sold. Negative balances need reconciliation.
          </p>
        </section>
        {hasPermission(s.role, "materials:update") && !!active.length && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 print:hidden">
            <h2 className="font-semibold">Record production or stock</h2>
            <p className="my-3 text-slate-600">
              Enter opening stock once per material, before all recorded sales and loads. To reconcile a
              physical count, enter the signed difference as an adjustment.
            </p>
            <EntryForm save={recordStock} label="Record stock">
              <input type="hidden" name="id" value={randomUUID()} />
              <label>
                Material
                <select name="materialId" required defaultValue="">
                  <option disabled value="">
                    Select material
                  </option>
                  {active.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} · {m.unit}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Entry type
                <select name="kind">
                  <option>Production</option>
                  <option>Opening</option>
                  <option>Adjustment</option>
                </select>
              </label>
              <label>
                Date
                <input name="day" type="date" defaultValue={today} max={today} required />
              </label>
              <label>
                Quantity
                <input name="quantity" type="number" required step="0.001" />
              </label>
              <label className="col-span-full">
                Note (required for adjustments)
                <input name="note" maxLength={200} />
              </label>
            </EntryForm>
          </section>
        )}
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="font-semibold mb-3">Production and adjustment history · {count}</h2>
          {history.map((e) => (
            <div key={e.id} className="grid grid-cols-2 gap-2 border-t border-slate-100 py-3 md:grid-cols-5">
              <span>{e.day}</span>
              <span>{e.material.name}</span>
              <span>{e.kind}</span>
              <strong>
                {number.format(Number(e.quantity))} {e.material.unit}
              </strong>
              <span className="break-words">{e.note}</span>
            </div>
          ))}
          <div className="flex gap-4 text-blue-700">
            {page > 1 && <Link href={"?page=" + (page - 1)}>Previous</Link>}
            {page * PAGE_SIZE < count && <Link href={"?page=" + (page + 1)}>Next</Link>}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
