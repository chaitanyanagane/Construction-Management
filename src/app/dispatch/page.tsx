import { operationsReady } from "@/lib/db/operationsReady";
import { Pending } from "@/components/operations/Pending";
import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db/client";
import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import { formatDate, formatNumber } from "@/lib/utils";
import { ledgerPage, pageWindow, PAGE_SIZE } from "@/lib/ledger";
import { EntryForm } from "@/components/operations/EntryForm";
import { dispatchLoad } from "@/server/actions/operations";

export const metadata = { title: "Trips and challans" };

/** List dispatch history and issue a printable challan for a single vehicle load. */
export default async function Dispatch({
  searchParams,
}: {
  searchParams: Promise<{ vehicle?: string; page?: string }>;
}) {
  const s = await requirePageSession();
  const { organizationId, role } = s;
  if (!hasPermission(role, "dispatch:manage")) notFound();
  if (!(await operationsReady(prisma))) return <Pending session={s} />;
  const today = getDayBoundsInTimezone(s.timezone).dateLabel;
  const query = await searchParams;
  const page = ledgerPage(query.page);
  const where = { organizationId, vehicleId: query.vehicle || undefined };
  const active = { organizationId, isActive: true };
  const [customers, vehicles, materials, trips, total] = await Promise.all([
    prisma.customer.findMany({
      where: active,
      select: { id: true, name: true, phone: true },
      orderBy: { name: "asc" },
    }),
    prisma.vehicle.findMany({
      where: { organizationId },
      select: { id: true, registrationNumber: true, isActive: true },
      orderBy: { registrationNumber: "asc" },
    }),
    prisma.material.findMany({
      where: active,
      select: { id: true, name: true, unit: true },
      orderBy: { name: "asc" },
    }),
    prisma.dispatchTrip.findMany({
      where,
      ...pageWindow(page),
      orderBy: [{ day: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    }),
    prisma.dispatchTrip.count({ where }),
  ]);
  const url = (n: number) =>
    "/dispatch?" + new URLSearchParams({ page: String(n), vehicle: query.vehicle ?? "" });
  return (
    <AppShell orgName={s.orgName} userName={s.name} userRole={role}>
      <div className="space-y-5">
        <h1 className="text-2xl font-bold tracking-tight">Trips &amp; challans</h1>
        <details className="rounded-xl border border-slate-200 bg-white p-5" open={total === 0}>
          <summary className="cursor-pointer font-semibold text-blue-700">New dispatch</summary>
          <p className="my-3 text-sm text-slate-600">
            Issue one delivery challan per load. Billing is available after delivery.
          </p>
          <EntryForm save={dispatchLoad} label="Issue challan">
            <input type="hidden" name="key" value={randomUUID()} />
            <label>
              Dispatch date
              <input required type="date" name="day" max={today} defaultValue={today} />
            </label>
            <label>
              Vehicle source
              <select name="vehicleSource" required defaultValue="">
                <option value="" disabled>
                  Select source
                </option>
                <option value="Self">Self vehicle</option>
                <option value="Customer">Customer vehicle</option>
              </select>
            </label>
            <label>
              Vehicle
              <select required name="vehicleId" defaultValue="">
                <option disabled value="">
                  Select vehicle
                </option>
                {vehicles
                  .filter((v) => v.isActive)
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.registrationNumber}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Customer
              <select required name="customerId" defaultValue="">
                <option disabled value="">
                  Select customer
                </option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.phone}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Destination
              <input required name="destination" maxLength={180} />
            </label>
            <label>
              Material
              <select required name="materialId" defaultValue="">
                <option disabled value="">
                  Select material
                </option>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {m.unit}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quantity in selected unit
              <input name="quantity" type="number" step="0.01" min="0.01" required />
            </label>
            <label>
              Unit rate (₹) · optional
              <input
                name="rate"
                type="number"
                step="0.01"
                min="0.01"
                max="99999999.99"
                placeholder="Use billing rate if blank"
              />
            </label>
            <label>
              Driver
              <input required name="driver" maxLength={180} />
            </label>
          </EntryForm>
        </details>
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">Trip register · {total}</h2>
            <form className="flex gap-2 text-sm">
              <select
                aria-label="Filter by vehicle"
                name="vehicle"
                defaultValue={query.vehicle ?? ""}
                className="rounded-lg border border-slate-300 px-2"
              >
                <option value="">All vehicles</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registrationNumber}
                  </option>
                ))}
              </select>
              <button className="rounded-lg border border-slate-300 px-3 py-2">Filter</button>
            </form>
          </div>
          {!trips.length && <p className="py-4 text-sm text-slate-600">No trips for this selection.</p>}
          {trips.map((t) => (
            <Link
              key={t.id}
              href={"/dispatch/" + t.id}
              className="grid gap-2 border-t border-slate-200 py-4 text-sm hover:bg-blue-50 sm:grid-cols-4"
            >
              <div>
                <strong className="text-blue-700">{t.number}</strong>
                <p>{formatDate(t.day)}</p>
              </div>
              <div className="break-words">
                {t.customerName}
                <p className="text-slate-600">{t.destination}</p>
              </div>
              <div>
                {t.registration} {t.vehicleSource && " · " + t.vehicleSource}{" "}
                {t.rate && " · ₹" + t.rate.toFixed(2) + "/" + t.unit}
                <p>
                  {formatNumber(Number(t.quantity))} {t.unit} · {t.materialName}
                </p>
              </div>
              <strong className="sm:text-right">{t.invoiceId ? "Billed" : t.status} →</strong>
            </Link>
          ))}
          <div className="flex gap-5 text-sm text-blue-700">
            {page > 1 && <Link href={url(page - 1)}>← Previous</Link>}
            {page * PAGE_SIZE < total && <Link href={url(page + 1)}>Next →</Link>}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
