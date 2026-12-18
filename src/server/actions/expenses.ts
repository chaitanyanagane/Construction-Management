"use server";
import { pageWindow } from "@/lib/ledger";
import type { Prisma } from "@prisma/client";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requirePermission } from "@/lib/auth/session";
import { expenseSchema } from "@/lib/validation/schemas";
import { logAuditEvent } from "@/lib/audit";
import { decimalToNumber } from "@/server/services/types";
import { actionErr, actionOk, handleActionError, type ActionResult } from "./actionResult";

export interface ExpenseDTO {
  id: string;
  date: string;
  category: string;
  amount: number;
  paymentMethod: string;
  reference: string | null;
  notes: string | null;
}

/**
 * Lists operational plant & office expenses for the organization.
 */
export async function listExpensesAction(
  page = 1,
): Promise<ActionResult<{ rows: ExpenseDTO[]; total: number }>> {
  try {
    const session = await requirePermission("expenses:read");
    const where: Prisma.ExpenseWhereInput = { organizationId: session.organizationId };
    const total = await prisma.expense.count({ where });
    const rows = await prisma.expense.findMany({
      where,
      ...pageWindow(page),
      orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    });

    return actionOk({
      total,
      rows: rows.map((e) => ({
        id: e.id,
        date: e.date.toISOString(),
        category: e.category,
        amount: decimalToNumber(e.amount),
        paymentMethod: e.paymentMethod,
        reference: e.reference,
        notes: e.notes,
      })),
    });
  } catch (error) {
    return handleActionError(error);
  }
}

/**
 * Records a new operational expense with audit trail.
 */
export async function createExpenseAction(input: unknown): Promise<ActionResult<ExpenseDTO>> {
  try {
    const session = await requirePermission("expenses:create");
    const parsed = expenseSchema.safeParse(input);
    if (!parsed.success) {
      return actionErr(parsed.error.issues[0]?.message ?? "Invalid expense entry.");
    }

    const expenseDate = parsed.data.date ? new Date(parsed.data.date) : new Date();

    const created = await prisma.expense.create({
      data: {
        organizationId: session.organizationId,
        date: expenseDate,
        category: parsed.data.category,
        amount: parsed.data.amount,
        paymentMethod: parsed.data.paymentMethod,
        reference: parsed.data.reference?.trim() || null,
        notes: parsed.data.notes?.trim() || null,
        createdBy: session.id,
      },
    });

    await logAuditEvent({
      organizationId: session.organizationId,
      userId: session.id,
      action: "EXPENSE_CREATED",
      entityType: "Expense",
      entityId: created.id,
      metadata: { category: created.category, amount: parsed.data.amount },
    });

    revalidatePath("/expenses");
    revalidatePath("/reports");
    revalidatePath("/dashboard");

    return actionOk({
      id: created.id,
      date: created.date.toISOString(),
      category: created.category,
      amount: decimalToNumber(created.amount),
      paymentMethod: created.paymentMethod,
      reference: created.reference,
      notes: created.notes,
    });
  } catch (error) {
    return handleActionError(error);
  }
}
