import { AppShell } from "@/components/layout/AppShell";
import type { SessionUser } from "@/lib/auth/session";

/** Keep navigation usable before the operations tables are installed. */
export function Pending({ session }: { session: SessionUser }) {
  return (
    <AppShell userRole={session.role} orgName={session.orgName} userName={session.name}>
      <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <h1 className="font-semibold">Operations setup pending</h1>
        <p className="mt-2 text-sm">
          The operations database migration is required for this register. Existing invoices and customer ledgers
          remain available.
        </p>
      </div>
    </AppShell>
  );
}
