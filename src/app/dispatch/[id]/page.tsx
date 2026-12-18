import { operationsReady } from "@/lib/db/operationsReady";
import { Pending } from "@/components/operations/Pending";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db/client";
import { formatDate, formatNumber } from "@/lib/utils";
import { EntryForm } from "@/components/operations/EntryForm";
import { PrintButton } from "@/components/operations/PrintButton";
import { finishTrip } from "@/server/actions/operations";

export const metadata = { title: "Delivery challan" };

/** Print the original dispatch details and allow a single delivery or cancellation. */
export default async function Challan({ params }: { params: Promise<{ id: string }> }) {
  const s = await requirePageSession();
  if (!hasPermission(s.role, "dispatch:manage")) notFound();
  if (!(await operationsReady(prisma))) return <Pending session={s} />;
  const { id } = await params;
  const t = await prisma.dispatchTrip.findFirst({
    where: { id, organizationId: s.organizationId },
    include: { organization: { select: { address: true, gstin: true } } },
  });
  if (!t) notFound();
  return (
    <AppShell orgName={s.orgName} userName={s.name} userRole={s.role}>
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center justify-between text-blue-700 print:hidden">
          <Link href="/dispatch">← Trip register</Link>
          <PrintButton />
        </div>
        <article className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-9">
          <div>
            <h1 className="text-xl font-bold">{s.orgName}</h1>
            <p className="text-sm">
              {t.organization.address} · GSTIN {t.organization.gstin}
            </p>
          </div>
          <div className="border-y border-slate-300 py-4">
            <h2 className="text-2xl font-bold">Delivery challan</h2>
            <p className="mt-2 text-sm">
              {t.number} · {formatDate(t.day)} · {t.status}
            </p>
          </div>
          <dl className="grid gap-5 sm:grid-cols-2">
            {Object.entries({
              Customer: t.customerName,
              Destination: t.destination,
              Vehicle: t.registration,
              "Vehicle source": t.vehicleSource ?? "Unspecified",
              ...(t.rate
                ? {
                    "Unit rate": "₹" + t.rate.toFixed(2) + " / " + t.unit,
                    "Load value before tax": "₹" + t.rate.mul(t.quantity).toFixed(2),
                  }
                : {}),
              Driver: t.driver,
              Material: t.materialName,
              Quantity: formatNumber(Number(t.quantity)) + " " + t.unit,
            }).map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-slate-600">{label}</dt>
                <dd className="break-words font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex justify-between gap-4 pt-14 text-sm">
            <span className="border-t border-slate-400 pt-2">Dispatched by</span>
            <span className="border-t border-slate-400 pt-2">Received by / date</span>
          </div>
        </article>
        <div className="print:hidden">
          {t.status === "Dispatched" && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <EntryForm save={finishTrip} label="Update trip">
                <input name="id" type="hidden" value={id} />
                <label>
                  Trip outcome
                  <select required name="status" defaultValue="">
                    <option value="" disabled>
                      Select final status
                    </option>
                    <option>Delivered</option>
                    <option>Cancelled</option>
                  </select>
                </label>
                <p className="self-end text-sm text-slate-600">
                  This closes the trip. Only delivered loads can be billed.
                </p>
              </EntryForm>
            </div>
          )}
          {t.status === "Delivered" && (
            <Link
              className="inline-block rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white"
              href={t.invoiceId ? "/invoices/" + t.invoiceId : "/invoices/new?trip=" + id}
            >
              {t.invoiceId ? "View invoice" : "Bill this delivery"}
            </Link>
          )}
        </div>
      </div>
    </AppShell>
  );
}
