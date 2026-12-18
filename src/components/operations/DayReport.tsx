import { operationsReady } from "@/lib/db/operationsReady";
import { Pending } from "@/components/operations/Pending";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AppShell } from "@/components/layout/AppShell";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { hasPermission } from "@/lib/permissions";
import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";
import { reconcile } from "@/lib/reconciliation";
import { prisma } from "@/lib/db/client";
import { cashBook, tankBook } from "@/server/services/closing";
import { saveCount } from "@/server/actions/operations";
import { EntryForm } from "./EntryForm";
import { PrintButton } from "./PrintButton";

export type DayProps = { searchParams: Promise<{ day?: string }> };

/** Render a daily register with live differences and a history of physical counts. */
export async function DayReport({ kind, searchParams }: DayProps & { kind: "cash" | "tank" }) {
  const s = await requirePageSession();
  const { organizationId, timezone, role } = s;
  const cash = kind === "cash";
  if (!hasPermission(role, cash ? "reports:view_financial" : "diesel:read")) notFound();
  if (!(await operationsReady(prisma))) return <Pending session={s} />;
  const today = getDayBoundsInTimezone(timezone).dateLabel;
  const day = (await searchParams).day ?? today;
  if (!z.string().date().safeParse(day).success || day > today) notFound();
  const range = { organizationId, ...getDayBoundsInTimezone(timezone, new Date(day + "T12:00:00Z")) };
  const [counts, book, tank] = await Promise.all([
    prisma.dailyCount.findMany({ where: { organizationId, day, kind }, orderBy: { createdAt: "desc" } }),
    cash ? cashBook(range) : null,
    cash ? null : tankBook(range),
  ]);
  const latest = counts[0];
  const opening = tank?.opening ?? Number(latest?.opening ?? 0);
  const movement = tank?.netTankStockLitres ?? book?.methods[0].net ?? 0;
  const measured = latest ? Number(latest.measured) : null;
  const { expected, variance } = reconcile(opening, movement, 0, measured);
  const fmt = (n: number) => (cash ? formatCurrency(n) : formatNumber(n) + " L");
  const title = cash ? "Daily closing" : "Tank reconciliation";
  const metrics = [
    ["Opening", cash && !latest ? "Pending" : fmt(opening)],
    ["Net movement", fmt(movement)],
    ["Expected closing", cash && !latest ? "Pending" : fmt(expected)],
    ["Counted", measured === null ? "Pending" : fmt(measured)],
    ["Variance", variance === null ? "Pending" : fmt(variance)],
  ];
  return (
    <AppShell orgName={s.orgName} userName={s.name} userRole={role}>
      <div className="space-y-5 tabular-nums">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-slate-600">
              {s.orgName} · {formatDate(day)}
            </p>
            <h1 className="text-2xl font-bold">{title}</h1>
          </div>
          <form className="flex flex-wrap gap-2 print:hidden">
            <input
              type="date"
              aria-label="Report date"
              name="day"
              max={today}
              required
              defaultValue={day}
              className="rounded-lg border border-slate-300 bg-white px-3"
            />
            <button className="rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white">View</button>
            <PrintButton />
          </form>
        </header>
        <section className="rounded-xl bg-slate-900 p-5 text-white print:border print:bg-white print:text-black">
          <h2 className="mb-4 font-semibold">
            {cash ? "Cash drawer" : "Diesel tank"} · {latest ? "Count recorded" : "Awaiting count"}
          </h2>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {metrics.map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm opacity-80">{label}</dt>
                <dd
                  className={
                    "break-words text-lg font-bold " +
                    (label === "Variance" && variance ? "text-amber-300 print:text-black" : "")
                  }
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          {book && (
            <>
              <h2 className="font-bold">
                Sales · {formatCurrency(book.sales)} ({book.count} issued)
              </h2>
              <div className="overflow-auto">
                <table className="w-full text-right text-sm">
                  <thead>
                    <tr>
                      {["Method", "Received", "Reversed", "Expenses", "Net"].map((t) => (
                        <th className="p-2 first:text-left" key={t}>
                          {t}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {book.methods.map((m) => (
                      <tr className="border-t border-slate-200" key={m.method}>
                        <td className="p-2 text-left">{m.method.replace("_", " ")}</td>
                        {[m.received, m.reversed, m.spent, m.net].map((n, i) => (
                          <td className="p-2" key={i}>
                            {fmt(n)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="font-semibold">Net across methods · {fmt(book.net)}</p>
              <p className="text-sm text-slate-600">
                Only cash movements affect the drawer. Reversals count on their reversal date. Diesel purchases
                have no payment method and are excluded.
              </p>
            </>
          )}
          {tank && (
            <>
              <h2 className="font-bold">Fuel movements</h2>
              {Object.entries({
                Purchases: tank.purchasedLitres,
                "Vehicle issues": tank.vehicleConsumedLitres,
                "Plant issues": tank.plantConsumedLitres,
              }).map(([label, value]) => (
                <div key={label} className="flex justify-between border-b border-slate-100 pb-2 text-sm">
                  <span>{label}</span>
                  <strong>{fmt(value)}</strong>
                </div>
              ))}
              <p className="text-sm text-slate-600">
                Opening stock uses all earlier purchases less issues. Physical counts do not change book stock.
              </p>
            </>
          )}
        </section>
        {(cash || hasPermission(role, "diesel:create")) && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 print:hidden">
            <h2 className="mb-4 font-semibold">Record physical count</h2>
            <EntryForm key={day} save={saveCount} label="Record count">
              <input type="hidden" name="day" value={day} />
              <input type="hidden" name="kind" value={kind} />
              {cash && (
                <label>
                  Opening cash (₹)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    name="opening"
                    defaultValue={latest ? opening : undefined}
                  />
                </label>
              )}
              <label>
                {cash ? "Closing cash (₹)" : "Dip reading (L)"}
                <input required name="measured" type="number" min="0" step="0.01" />
              </label>
              <label>
                Notes
                <input name="notes" maxLength={300} />
              </label>
            </EntryForm>
          </section>
        )}
        {counts.length > 0 && (
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold">Count history</h2>
            {counts.map((c) => (
              <p key={c.id} className="mt-2 break-words text-sm">
                {c.createdAt.toLocaleString("en-IN", { timeZone: timezone })} ·{" "}
                {cash ? "Opening " + fmt(Number(c.opening)) + " · " : ""}Counted {fmt(Number(c.measured))}{" "}
                {c.notes}
              </p>
            ))}
          </section>
        )}
      </div>
    </AppShell>
  );
}
