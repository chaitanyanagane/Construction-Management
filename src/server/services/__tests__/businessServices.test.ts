import { describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { updateMaterialRate } from "../rateService";
import {
  cancelInvoiceTransactional,
  createInvoiceTransactional,
  getIndianFiscalYear,
} from "../invoiceService";
import {
  recordPaymentTransactional,
  reversePaymentTransactional,
} from "../paymentService";
import {
  recordDieselEntryTransactional,
  summarizeDieselEntries,
} from "../dieselService";
import type { ServiceActor } from "../types";

interface StoredRate {
  id: string;
  organizationId: string;
  materialId: string;
  rate: number;
  effectiveFrom: Date;
  effectiveTo: Date | null;
  createdBy: string;
}

interface StoredInvoiceItem {
  id: string;
  invoiceId: string;
  materialId: string | null;
  descriptionSnapshot: string;
  quantity: number;
  unit: string;
  rateSnapshot: number;
  discount: number;
  taxRate: number;
  taxableValue: number;
  taxAmount: number;
  lineTotal: number;
}

interface StoredInvoice {
  id: string;
  organizationId: string;
  invoiceNumber: string;
  customerId: string;
  invoiceDate: Date;
  status: "DRAFT" | "ISSUED" | "PARTIAL" | "PAID" | "CANCELLED";
  invoiceType: "TAX_INVOICE" | "NON_GST_BILL";
  placeOfSupply: string;
  supplierGstinSnapshot: string;
  customerGstinSnapshot: string | null;
  subtotal: number;
  discountTotal: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  roundOff: number;
  total: number;
  paidAmount: number;
  balanceDue: number;
  notes: string | null;
  idempotencyKey: string | null;
  createdBy: string;
  issuedAt: Date;
}

interface StoredPayment {
  id: string;
  organizationId: string;
  invoiceId: string;
  amount: number;
  method: "CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE";
  referenceNumber: string | null;
  paidAt: Date;
  receivedBy: string;
  notes: string | null;
  isReversed: boolean;
  reversalReason: string | null;
  reversedAt: Date | null;
  reversedBy: string | null;
  idempotencyKey: string | null;
}

/**
 * Creates a clean in-memory transactional double of PrismaClient for offline unit verification.
 */
function createInMemoryPrisma() {
  const orgs = [
    {
      id: "org-1",
      name: "Salunkhe Stone Crusher",
      stateCode: "27",
      gstin: "27AAACS1234F1Z5",
      invoicePrefix: "INV",
    },
  ];

  const customers = [
    {
      id: "cust-1",
      organizationId: "org-1",
      name: "Patil Infra",
      stateCode: "27",
      gstin: "27AAACP9999F1Z2",
      isActive: true,
    },
    {
      id: "cust-other-org",
      organizationId: "org-2",
      name: "Other Org Customer",
      stateCode: "29",
      gstin: null,
      isActive: true,
    },
  ];

  const materials = [
    {
      id: "mat-20mm",
      organizationId: "org-1",
      name: "20mm Basalt Aggregate",
      code: "20MM",
      unit: "Brass",
      defaultTaxRate: 5,
      isActive: true,
    },
  ];

  const rates: StoredRate[] = [
    {
      id: "rate-1",
      organizationId: "org-1",
      materialId: "mat-20mm",
      rate: 2000,
      effectiveFrom: new Date("2026-10-01T00:00:00Z"),
      effectiveTo: null,
      createdBy: "owner-1",
    },
  ];

  const sequences: Array<{
    id: string;
    organizationId: string;
    prefix: string;
    fiscalYear: string;
    currentNumber: number;
  }> = [];

  const invoices: StoredInvoice[] = [];
  const invoiceItems: StoredInvoiceItem[] = [];
  const payments: StoredPayment[] = [];
  const vehicles = [{ id: "veh-1", organizationId: "org-1" }];
  const dieselEntries: Array<{ id: string; totalCost: number }> = [];
  const auditLogs: Array<{ action: string; entityType: string; entityId: string }> =
    [];

  let seqCounter = 1;
  const nextId = (prefix: string) => `${prefix}-${seqCounter++}`;

  const tx = {
    $queryRaw: async () => [{installed:3}],
    organization: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        orgs.find((o) => o.id === where.id) ?? null,
    },
    customer: {
      findFirst: async ({
        where,
      }: {
        where: { id: string; organizationId: string; isActive?: boolean };
      }) =>
        customers.find(
          (c) =>
            c.id === where.id &&
            c.organizationId === where.organizationId &&
            (where.isActive === undefined || c.isActive === where.isActive)
        ) ?? null,
    },
    material: {
      findFirst: async ({
        where,
      }: {
        where: { id: string; organizationId: string };
      }) =>
        materials.find(
          (m) => m.id === where.id && m.organizationId === where.organizationId
        ) ?? null,
      findMany: async ({
        where,
      }: {
        where: { id: { in: string[] }; organizationId: string };
      }) =>
        materials
          .filter(
            (m) =>
              where.id.in.includes(m.id) &&
              m.organizationId === where.organizationId
          )
          .map((m) => ({
            ...m,
            rates: rates
              .filter(
                (r) =>
                  r.materialId === m.id &&
                  r.organizationId === m.organizationId &&
                  r.effectiveTo === null
              )
              .slice(0, 1),
          })),
    },
    materialRate: {
      findMany: async ({
        where,
      }: {
        where: { organizationId: string; materialId: string };
      }) =>
        rates.filter(
          (r) =>
            r.organizationId === where.organizationId &&
            r.materialId === where.materialId
        ),
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { effectiveTo: Date };
      }) => {
        const found = rates.find((r) => r.id === where.id);
        if (found) found.effectiveTo = data.effectiveTo;
        return found;
      },
      create: async ({ data }: { data: Omit<StoredRate, "id"> }) => {
        const row: StoredRate = { id: nextId("rate"), ...data };
        rates.push(row);
        return row;
      },
    },
    invoiceSequence: {
      upsert: async ({
        where,
        create,
      }: {
        where: {
          organizationId_prefix_fiscalYear: {
            organizationId: string;
            prefix: string;
            fiscalYear: string;
          };
        };
        create: {
          organizationId: string;
          prefix: string;
          fiscalYear: string;
          currentNumber: number;
        };
      }) => {
        const key = where.organizationId_prefix_fiscalYear;
        const found = sequences.find(
          (s) =>
            s.organizationId === key.organizationId &&
            s.prefix === key.prefix &&
            s.fiscalYear === key.fiscalYear
        );
        if (found) {
          found.currentNumber += 1;
          return found;
        }
        const created = { id: nextId("seq"), ...create };
        sequences.push(created);
        return created;
      },
    },
    invoice: {
      findFirst: async ({
        where,
      }: {
        where: {
          id?: string;
          organizationId: string;
          idempotencyKey?: string;
        };
      }) =>
        invoices.find(
          (inv) =>
            inv.organizationId === where.organizationId &&
            (where.id === undefined || inv.id === where.id) &&
            (where.idempotencyKey === undefined ||
              inv.idempotencyKey === where.idempotencyKey)
        ) ?? null,
      create: async ({
        data,
      }: {
        data: Omit<StoredInvoice, "id"> & {
          items: { create: Array<Omit<StoredInvoiceItem, "id" | "invoiceId">> };
        };
      }) => {
        const { items: nestedItems, ...rest } = data;
        const inv: StoredInvoice = { id: nextId("inv"), ...rest };
        invoices.push(inv);
        for (const item of nestedItems.create) {
          invoiceItems.push({
            id: nextId("item"),
            invoiceId: inv.id,
            ...item,
          });
        }
        return inv;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<StoredInvoice>;
      }) => {
        const found = invoices.find((i) => i.id === where.id);
        if (found) Object.assign(found, data);
        return found;
      },
    },
    payment: {
      findFirst: async ({
        where,
      }: {
        where: {
          id?: string;
          organizationId: string;
          idempotencyKey?: string;
          referenceNumber?: string;
          isReversed?: boolean;
        };
      }) => {
        const found =
          payments.find(
            (p) =>
              p.organizationId === where.organizationId &&
              (where.id === undefined || p.id === where.id) &&
              (where.idempotencyKey === undefined ||
                p.idempotencyKey === where.idempotencyKey) &&
              (where.referenceNumber === undefined ||
                p.referenceNumber === where.referenceNumber) &&
              (where.isReversed === undefined ||
                p.isReversed === where.isReversed)
          ) ?? null;
        if (!found) return null;
        return {
          ...found,
          invoice: invoices.find((i) => i.id === found.invoiceId)!,
        };
      },
      findMany: async ({
        where,
      }: {
        where: { organizationId: string; invoiceId: string; isReversed: boolean };
      }) =>
        payments.filter(
          (p) =>
            p.organizationId === where.organizationId &&
            p.invoiceId === where.invoiceId &&
            p.isReversed === where.isReversed
        ),
      create: async ({
        data,
      }: {
        data: Omit<
          StoredPayment,
          "id" | "isReversed" | "reversalReason" | "reversedAt" | "reversedBy"
        >;
      }) => {
        const row: StoredPayment = {
          id: nextId("pay"),
          isReversed: false,
          reversalReason: null,
          reversedAt: null,
          reversedBy: null,
          ...data,
        };
        payments.push(row);
        return row;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<StoredPayment>;
      }) => {
        const found = payments.find((p) => p.id === where.id);
        if (found) Object.assign(found, data);
        return found;
      },
    },
    vehicle: {
      findFirst: async ({
        where,
      }: {
        where: { id: string; organizationId: string };
      }) =>
        vehicles.find(
          (v) => v.id === where.id && v.organizationId === where.organizationId
        ) ?? null,
    },
    dieselEntry: {
      create: async ({ data }: { data: { totalCost: number } }) => {
        const row = { id: nextId("dsl"), totalCost: data.totalCost };
        dieselEntries.push(row);
        return row;
      },
    },
    auditLog: {
      create: async ({
        data,
      }: {
        data: { action: string; entityType: string; entityId: string };
      }) => {
        auditLogs.push(data);
        return data;
      },
    },
  };

  const client = {
    $transaction: async <T>(fn: (t: typeof tx) => Promise<T>): Promise<T> =>
      fn(tx),
  } as unknown as PrismaClient;

  return { client, rates, invoices, invoiceItems, payments, auditLogs };
}

const ownerActor: ServiceActor = {
  userId: "owner-1",
  organizationId: "org-1",
  role: "OWNER",
};

const accountantActor: ServiceActor = {
  userId: "acct-1",
  organizationId: "org-1",
  role: "ACCOUNTANT",
};

const operatorActor: ServiceActor = {
  userId: "op-1",
  organizationId: "org-1",
  role: "OPERATOR",
};

describe("Core Business Services & Transaction Rules", () => {
  it("computes Indian fiscal year correctly across March/April boundary", () => {
    expect(getIndianFiscalYear(new Date("2026-03-31T00:00:00Z"))).toBe(
      "2025-26"
    );
    expect(getIndianFiscalYear(new Date("2026-04-01T00:00:00Z"))).toBe(
      "2026-27"
    );
  });

  it("closes prior MaterialRate cleanly, blocks overlapping effective dates, and preserves issued invoice snapshots", async () => {
    const db = createInMemoryPrisma();

    // Issue first invoice at ₹2000/Brass (5 Brass => taxable 10000 + 5% GST = 10500)
    const inv1 = await createInvoiceTransactional(db.client, ownerActor, {
      customerId: "cust-1",
      invoiceDate: new Date("2026-11-01T00:00:00Z"),
      invoiceType: "TAX_INVOICE",
      idempotencyKey: "idem-inv-1",
      items: [{ materialId: "mat-20mm", quantity: 5, discount: 0 }],
    });

    expect(inv1.invoiceNumber).toBe("INV/2026-27/0001");
    expect(inv1.total).toBe(10500);

    // Retry with same idempotency key -> returns identical invoice without incrementing sequence
    const inv1Retry = await createInvoiceTransactional(db.client, ownerActor, {
      customerId: "cust-1",
      invoiceDate: new Date("2026-11-01T00:00:00Z"),
      invoiceType: "TAX_INVOICE",
      idempotencyKey: "idem-inv-1",
      items: [{ materialId: "mat-20mm", quantity: 5, discount: 0 }],
    });
    expect(inv1Retry.id).toBe(inv1.id);
    expect(db.invoices).toHaveLength(1);

    // Update material rate to ₹2400/Brass starting Dec 1
    await updateMaterialRate(db.client, ownerActor, {
      materialId: "mat-20mm",
      rate: 2400,
      effectiveFrom: new Date("2026-12-01T00:00:00Z"),
    });

    expect(db.rates[0].effectiveTo?.toISOString()).toBe(
      "2026-12-01T00:00:00.000Z"
    );
    expect(db.rates[1].rate).toBe(2400);

    // Attempting an earlier overlapping effective date fails (both historical & active)
    await expect(
      updateMaterialRate(db.client, ownerActor, {
        materialId: "mat-20mm",
        rate: 2100,
        effectiveFrom: new Date("2026-11-15T00:00:00Z"),
      })
    ).rejects.toThrow(/overlaps with a historical rate period/i);

    await expect(
      updateMaterialRate(db.client, ownerActor, {
        materialId: "mat-20mm",
        rate: 2100,
        effectiveFrom: new Date("2026-12-01T00:00:00Z"),
      })
    ).rejects.toThrow(/after the current active rate/i);

    // Verify first invoice snapshot remains immutable at ₹2000
    expect(db.invoiceItems[0].rateSnapshot).toBe(2000);
    expect(db.invoices[0].total).toBe(10500);

    // Issue second invoice -> picks up ₹2400 rate (5 Brass => 12000 + 600 GST = 12600)
    const inv2 = await createInvoiceTransactional(db.client, accountantActor, {
      customerId: "cust-1",
      invoiceDate: new Date("2026-12-05T00:00:00Z"),
      invoiceType: "TAX_INVOICE",
      items: [{ materialId: "mat-20mm", quantity: 5, discount: 0 }],
    });
    expect(inv2.invoiceNumber).toBe("INV/2026-27/0002");
    expect(inv2.total).toBe(12600);
  });

  it("blocks unauthorized rate overrides and cross-organization customer billing", async () => {
    const db = createInMemoryPrisma();

    // Accountant lacks rates:update permission -> cannot override catalog rate
    await expect(
      createInvoiceTransactional(db.client, accountantActor, {
        customerId: "cust-1",
        invoiceDate: new Date("2026-12-05T00:00:00Z"),
        invoiceType: "TAX_INVOICE",
        items: [
          {
            materialId: "mat-20mm",
            quantity: 2,
            discount: 0,
            rateOverride: 1500,
          },
        ],
      })
    ).rejects.toThrow(/override official catalog material rates/i);

    // Billing customer from another organization fails
    await expect(
      createInvoiceTransactional(db.client, ownerActor, {
        customerId: "cust-other-org",
        invoiceDate: new Date("2026-12-05T00:00:00Z"),
        invoiceType: "TAX_INVOICE",
        items: [{ materialId: "mat-20mm", quantity: 2, discount: 0 }],
      })
    ).rejects.toThrow(/Active customer not found/i);
  });

  it("handles partial payments, duplicate reference/overpayment guards, and reversals cleanly", async () => {
    const db = createInMemoryPrisma();

    const inv = await createInvoiceTransactional(db.client, ownerActor, {
      customerId: "cust-1",
      invoiceDate: new Date("2026-12-05T00:00:00Z"),
      invoiceType: "TAX_INVOICE",
      items: [{ materialId: "mat-20mm", quantity: 5, discount: 0 }],
    });

    // Partial payment ₹4000
    const p1 = await recordPaymentTransactional(db.client, accountantActor, {
      invoiceId: inv.id,
      amount: 4000,
      method: "UPI",
      referenceNumber: "UTR-001",
      paidAt: new Date(),
    });
    expect(p1.invoiceStatus).toBe("PARTIAL");
    expect(p1.balanceDue).toBe(6500);

    // Duplicate UTR blocked
    await expect(
      recordPaymentTransactional(db.client, accountantActor, {
        invoiceId: inv.id,
        amount: 1000,
        method: "UPI",
        referenceNumber: "UTR-001",
        paidAt: new Date(),
      })
    ).rejects.toThrow(/already exists/i);

    // Overpayment blocked
    await expect(
      recordPaymentTransactional(db.client, accountantActor, {
        invoiceId: inv.id,
        amount: 7000,
        method: "CASH",
        paidAt: new Date(),
      })
    ).rejects.toThrow(/exceeds remaining balance/i);

    // Remaining ₹6500 -> PAID
    const p2 = await recordPaymentTransactional(db.client, accountantActor, {
      invoiceId: inv.id,
      amount: 6500,
      method: "BANK_TRANSFER",
      referenceNumber: "NEFT-002",
      paidAt: new Date(),
    });
    expect(p2.invoiceStatus).toBe("PAID");
    expect(p2.balanceDue).toBe(0);

    // Cannot cancel invoice while settled payments exist
    await expect(
      cancelInvoiceTransactional(db.client, ownerActor, inv.id, "Mistake")
    ).rejects.toThrow(/Reverse all payments first/i);

    // Reverse p2 -> reverts invoice back to PARTIAL with ₹6500 balance
    const rev = await reversePaymentTransactional(
      db.client,
      accountantActor,
      p2.paymentId,
      "NEFT bounced"
    );
    expect(rev.invoiceStatus).toBe("PARTIAL");
    expect(rev.balanceDue).toBe(6500);
    expect(rev.paidAmount).toBe(4000);
  });

  it("distinguishes diesel purchases from operational consumption without double-counting", async () => {
    const summary = summarizeDieselEntries([
      { entryType: "FUEL_PURCHASE", litres: 1000, totalCost: 90000 },
      { entryType: "FUEL_ISSUED_VEHICLE", litres: 120, totalCost: 10800 },
      { entryType: "FUEL_ISSUED_PLANT", litres: 150, totalCost: 13500 },
    ]);

    expect(summary.purchasedLitres).toBe(1000);
    expect(summary.consumedLitres).toBe(270);
    expect(summary.consumedExpense).toBe(24300);
    expect(summary.netTankStockLitres).toBe(730);

    const db = createInMemoryPrisma();
    const logged = await recordDieselEntryTransactional(
      db.client,
      operatorActor,
      {
        vehicleId: "veh-1",
        date: new Date("2026-12-06T00:00:00Z"),
        litres: 100,
        ratePerLitre: 91.5,
        entryType: "FUEL_ISSUED_VEHICLE",
      }
    );
    expect(logged.totalCost).toBe(9150);
  });
});
