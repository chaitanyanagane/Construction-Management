import { CustomerPrices } from "@/components/operations/CustomerPrices";
import { getDayBoundsInTimezone } from "@/lib/formatting/timezone";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db/client";
import { customerLedger } from "@/lib/customerLedger";
import { Statement } from "@/components/customers/Statement";

export const metadata = { title: "Customer ledger" };

/** Scope every account and related movement to the signed-in organization. */
export default async function CustomerLedgerPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePageSession();
  const { organizationId, role } = session;
  if (
    !hasPermission(role, "customers:read") ||
    !hasPermission(role, "invoices:read") ||
    !hasPermission(role, "payments:read")
  )
    notFound();
  const { id } = await params;
  const customer = await prisma.customer.findFirst({
    where: { organizationId, id },
    select: {
      name: true,
      phone: true,
      isActive: true,
      invoices: {
        where: { organizationId, status: { notIn: ["CANCELLED", "DRAFT"] } },
        orderBy: [{ invoiceDate: "asc" }, { createdAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          invoiceDate: true,
          invoiceNumber: true,
          total: true,
          status: true,
          payments: {
            where: { organizationId },
            orderBy: [{ paidAt: "asc" }, { id: "asc" }],
            select: {
              amount: true,
              paidAt: true,
              method: true,
              referenceNumber: true,
              isReversed: true,
              reversedAt: true,
              reversalReason: true,
            },
          },
        },
      },
    },
  });
  if (!customer) notFound();
  return (
    <AppShell userRole={role} orgName={session.orgName} userName={session.name}>
      <div className="space-y-5">
        <Link href="/customers" className="text-sm font-medium text-blue-700 print:hidden">
          ← Customers
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-600">{session.orgName} · Customer ledger</p>
            <h1 className="text-2xl font-bold tracking-tight">{customer.name}</h1>
            <p className="text-sm text-slate-600">{customer.phone}</p>
          </div>
          {customer.isActive && hasPermission(role, "invoices:create") && (
            <Link
              href={"/invoices/new?customer=" + id}
              className="rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 print:hidden"
            >
              New invoice
            </Link>
          )}
        </div>
        {customer.isActive && hasPermission(role, "rates:update") && (
          <CustomerPrices
            customerId={id}
            organizationId={organizationId}
            today={getDayBoundsInTimezone(session.timezone).dateLabel}
          />
        )}
        <Statement account={customerLedger(customer.invoices)} name={customer.name} />
      </div>
    </AppShell>
  );
}
