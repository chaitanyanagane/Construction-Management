import { linkTrip } from "./linkTrip";
import { operationsReady } from "@/lib/db/operationsReady";
export { cancelInvoiceTransactional } from "./cancelInvoice";
import type { InvoiceStatus, PrismaClient } from "@prisma/client";
import { assertPermission, hasPermission } from "@/lib/permissions";
import { calculateInvoiceTaxes } from "@/lib/tax/engine";
import { decimalToNumber, ServiceError, type ServiceActor } from "./types";

import type { CreateInvoiceRequest, CreatedInvoiceSummary } from "./invoiceTypes";
export type { CreateInvoiceRequest, CreatedInvoiceSummary, CreateInvoiceItemRequest } from "./invoiceTypes";
/**
 * Computes Indian financial year label (April–March), e.g., "2026-27".
 */
export function getIndianFiscalYear(date: Date): string {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth(); // 0-indexed: Jan=0, Apr=3
  const startYear = month >= 3 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, "0");
  return `${startYear}-${endShort}`;
}

/**
 * Creates a draft or issued invoice inside a transaction:
 * - Resolves authoritative material rates & tax rates from DB (unless user has rate override permission)
 * - Snapshots supplier/customer GSTIN, material descriptions, rates, and tax breakdown
 * - Atomically increments per-org fiscal year InvoiceSequence
 * - Enforces idempotency when idempotencyKey is provided
 */
export async function createInvoiceTransactional(
  db: PrismaClient,
  actor: ServiceActor,
  input: CreateInvoiceRequest,
): Promise<CreatedInvoiceSummary> {
  assertPermission(actor.role, "invoices:create");

  if (!input.items || input.items.length === 0) {
    throw new ServiceError("VALIDATION", "At least one invoice line item is required.");
  }

  return db.$transaction(async (tx) => {
    if (input.idempotencyKey) {
      const existing = await tx.invoice.findFirst({
        where: {
          organizationId: actor.organizationId,
          idempotencyKey: input.idempotencyKey,
        },
      });
      if (existing) {
        return {
          id: existing.id,
          invoiceNumber: existing.invoiceNumber,
          status: existing.status,
          total: decimalToNumber(existing.total),
          balanceDue: decimalToNumber(existing.balanceDue),
          subtotal: decimalToNumber(existing.subtotal),
          cgst: decimalToNumber(existing.cgst),
          sgst: decimalToNumber(existing.sgst),
          igst: decimalToNumber(existing.igst),
        };
      }
    }

    const [org, customer] = await Promise.all([
      tx.organization.findUnique({ where: { id: actor.organizationId } }),
      tx.customer.findFirst({
        where: {
          id: input.customerId,
          organizationId: actor.organizationId,
          isActive: true,
        },
      }),
    ]);

    if (!org) {
      throw new ServiceError("NOT_FOUND", "Organization not found.");
    }
    if (!customer) {
      throw new ServiceError("NOT_FOUND", "Active customer not found.");
    }

    const materialIds = input.items.map((item) => item.materialId).filter((id): id is string => Boolean(id));

    const rateDate = input.rateDate ?? input.invoiceDate;
    const ready = await operationsReady(tx);
    const materials =
      materialIds.length > 0
        ? await tx.material.findMany({
            where: {
              id: { in: materialIds },
              isActive: true,
              organizationId: actor.organizationId,
            },
            include: {
              prices: !ready
                ? false
                : {
                    where: {
                      organizationId: actor.organizationId,
                      customerId: customer.id,
                      day: { lte: input.invoiceDate.toISOString().slice(0, 10) },
                    },
                    orderBy: { day: "desc" },
                    take: 1,
                  },
              rates: {
                where: {
                  effectiveFrom: { lte: rateDate },
                  OR: [{ effectiveTo: null }, { effectiveTo: { gt: rateDate } }],
                },
                orderBy: { effectiveFrom: "desc" },
                take: 1,
              },
            },
          })
        : [];

    const materialMap = new Map(materials.map((m) => [m.id, m]));
    const canOverrideRates = hasPermission(actor.role, "rates:update");

    const delivery = input.tripId
      ? await tx.dispatchTrip.findFirst({
          where: {
            id: input.tripId,
            organizationId: actor.organizationId,
            status: "Delivered",
            invoiceId: null,
          },
          select: { rate: true },
        })
      : null;
    const resolvedLines = input.items.map((line) => {
      const material = line.materialId ? materialMap.get(line.materialId) : undefined;
      if (line.materialId && !material) {
        throw new ServiceError("NOT_FOUND", "Referenced material was not found.");
      }

      const activeDbRate = decimalToNumber(
        delivery?.rate ?? material?.prices?.[0]?.rate ?? material?.rates[0]?.rate ?? 0,
      );

      if (material && activeDbRate <= 0) throw new ServiceError("VALIDATION", "No rate for this date.");
      if (line.expectedRate !== undefined && line.expectedRate !== activeDbRate) {
        throw new ServiceError("CONFLICT", "Catalog price changed. Refresh and check the invoice.");
      }
      let appliedRate = activeDbRate;
      if (typeof line.rateOverride === "number") {
        if (material && !canOverrideRates && line.rateOverride !== activeDbRate) {
          throw new ServiceError("FORBIDDEN", "Your role cannot override official catalog material rates.");
        }
        appliedRate = line.rateOverride;
      }

      if (appliedRate <= 0) {
        throw new ServiceError(
          "VALIDATION",
          `No active rate configured for ${material?.name ?? line.description ?? "line item"}.`,
        );
      }

      const descriptionSnapshot = line.description?.trim() || material?.name || "Aggregate Supply";
      const unit = line.unit?.trim() || material?.unit || "Brass";
      if (material && unit !== material.unit)
        throw new ServiceError("CONFLICT", "Material unit changed. Refresh the invoice.");
      const taxRate =
        typeof line.taxRate === "number"
          ? line.taxRate
          : material
            ? decimalToNumber(material.defaultTaxRate)
            : 5;

      return {
        materialId: material?.id ?? null,
        descriptionSnapshot,
        quantity: line.quantity,
        unit,
        rate: appliedRate,
        discount: line.discount || 0,
        taxRate,
      };
    });

    const taxSummary = calculateInvoiceTaxes({
      supplierStateCode: org.stateCode,
      placeOfSupplyStateCode: customer.stateCode,
      isGstInvoice: input.invoiceType === "TAX_INVOICE",
      items: resolvedLines.map((line) => ({
        quantity: line.quantity,
        rate: line.rate,
        discount: line.discount,
        taxRatePercent: line.taxRate,
      })),
    });

    const fiscalYear = getIndianFiscalYear(input.invoiceDate);
    const prefix = org.invoicePrefix || "INV";
    const isDraft = input.status === "DRAFT";
    const effectivePrefix = isDraft ? `${prefix}-DRF` : prefix;

    const seq = await tx.invoiceSequence.upsert({
      where: {
        organizationId_prefix_fiscalYear: {
          organizationId: actor.organizationId,
          prefix: effectivePrefix,
          fiscalYear,
        },
      },
      create: {
        organizationId: actor.organizationId,
        prefix: effectivePrefix,
        fiscalYear,
        currentNumber: 1,
      },
      update: {
        currentNumber: { increment: 1 },
      },
    });

    const paddedSeq = String(seq.currentNumber).padStart(4, "0");
    const invoiceNumber = `${effectivePrefix}/${fiscalYear}/${paddedSeq}`;
    const targetStatus: InvoiceStatus = isDraft ? "DRAFT" : "ISSUED";

    const discountTotal = resolvedLines.reduce((sum, item) => sum + item.discount, 0);

    const created = await tx.invoice.create({
      data: {
        organizationId: actor.organizationId,
        invoiceNumber,
        customerId: customer.id,
        invoiceDate: input.invoiceDate,
        status: targetStatus,
        invoiceType: input.invoiceType,
        placeOfSupply: `${customer.stateCode} - Supply`,
        supplierGstinSnapshot: org.gstin ?? "",
        customerGstinSnapshot: customer.gstin ?? null,
        subtotal: taxSummary.subtotal,
        discountTotal,
        taxableValue: taxSummary.taxableValue,
        cgst: taxSummary.cgst,
        sgst: taxSummary.sgst,
        igst: taxSummary.igst,
        roundOff: taxSummary.roundOff,
        total: taxSummary.grandTotal,
        paidAmount: 0,
        balanceDue: isDraft ? 0 : taxSummary.grandTotal,
        notes: input.notes?.trim() || null,
        idempotencyKey: input.idempotencyKey || null,
        createdBy: actor.userId,
        issuedAt: new Date(),
        items: {
          create: resolvedLines.map((line, index) => {
            const calculated = taxSummary.items[index];
            return {
              materialId: line.materialId,
              descriptionSnapshot: line.descriptionSnapshot,
              quantity: line.quantity,
              unit: line.unit,
              rateSnapshot: line.rate,
              discount: line.discount,
              taxRate: line.taxRate,
              taxableValue: calculated.taxableValue,
              taxAmount: calculated.taxAmount,
              lineTotal: calculated.total,
            };
          }),
        },
      },
    });

    await linkTrip(tx, actor, input, created.id, resolvedLines);
    await tx.auditLog.create({
      data: {
        organizationId: actor.organizationId,
        userId: actor.userId,
        action: isDraft ? "INVOICE_DRAFTED" : "INVOICE_ISSUED",
        entityType: "Invoice",
        entityId: created.id,
        metadata: JSON.stringify({
          invoiceNumber,
          customerId: customer.id,
          total: taxSummary.grandTotal,
          itemCount: resolvedLines.length,
        }),
      },
    });

    return {
      id: created.id,
      invoiceNumber: created.invoiceNumber,
      status: created.status,
      total: decimalToNumber(created.total),
      balanceDue: decimalToNumber(created.balanceDue),
      subtotal: decimalToNumber(created.subtotal),
      cgst: decimalToNumber(created.cgst),
      sgst: decimalToNumber(created.sgst),
      igst: decimalToNumber(created.igst),
    };
  });
}
