import { AccountForm } from "@/components/auth/AccountForm";
import { AppShell } from "@/components/layout/AppShell";
import { requirePageSession } from "@/lib/auth/requirePageSession";
import { prisma } from "@/lib/db/client";
import { mailConfig } from "@/lib/auth/mail";
import { authIncident } from "@/lib/auth/security";

/** Display verification only for the currently signed-in address. */
export default async function AccountPage() {
  const user = await requirePageSession();
  const state = !mailConfig()
    ? undefined
    : await prisma.accountSecurity
        .findUnique({ where: { userId: user.id }, select: { verifiedEmail: true } })
        .catch((error) => {
          authIncident("verification-status", error);
          return undefined;
        });
  return (
    <AppShell orgName={user.orgName} userName={user.name} userRole={user.role}>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Account security</h1>
      <div className="grid max-w-4xl items-start gap-6 md:grid-cols-2">
        {state === undefined ? (
          <p>Email verification is unavailable. You can still change your password.</p>
        ) : state?.verifiedEmail === user.email ? (
          <p className="rounded-xl bg-green-50 p-5 text-green-800">Email verified · {user.email}</p>
        ) : (
          <AccountForm initial="send" email={user.email} />
        )}
        <AccountForm initial="change" />
      </div>
    </AppShell>
  );
}
