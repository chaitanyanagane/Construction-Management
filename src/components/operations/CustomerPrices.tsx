import { operationsReady } from "@/lib/db/operationsReady";
import { prisma } from "@/lib/db/client";
import { formatCurrency, formatDate } from "@/lib/utils";
import { savePrice } from "@/server/actions/operations";
import { EntryForm } from "./EntryForm";

/** Display effective prices and preserve prior agreements when scheduling changes. */
export async function CustomerPrices({
  customerId,
  organizationId,
  today,
}: {
  customerId: string;
  organizationId: string;
  today: string;
}) {
  if (!(await operationsReady(prisma))) return null;
  const [materials, prices] = await Promise.all([
    prisma.material.findMany({
      where: { organizationId, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, unit: true },
    }),
    prisma.contractPrice.findMany({
      where: { organizationId, customerId },
      include: { material: { select: { name: true, unit: true } } },
      orderBy: { day: "desc" },
    }),
  ]);
  return (
    <details className="rounded-xl border border-slate-200 bg-white p-5 print:hidden">
      <summary className="cursor-pointer font-semibold">
        Customer pricing · {prices.length} scheduled changes
      </summary>
      <p className="my-4 text-sm text-slate-600">
        A price applies from its start date until the next change. Leave the price blank to restore catalog
        pricing. Saving the same start date replaces that entry.
      </p>
      <EntryForm save={savePrice} label="Save price">
        <input type="hidden" name="customerId" value={customerId} />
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
          Effective from
          <input required type="date" name="day" defaultValue={today} />
        </label>
        <label>
          Unit price (₹)
          <input type="number" name="rate" min="0.01" step="0.01" placeholder="Catalog price" />
        </label>
      </EntryForm>
      {prices.map((p) => (
        <div
          key={p.id}
          className="mt-3 flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-3 text-sm"
        >
          <span>
            {formatDate(p.day)} · {p.material.name}
          </span>
          <strong>{p.rate ? formatCurrency(Number(p.rate)) + " / " + p.material.unit : "Catalog price"}</strong>
        </div>
      ))}
    </details>
  );
}
