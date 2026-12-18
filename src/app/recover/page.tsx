import { AccountForm } from "@/components/auth/AccountForm";

export const metadata = { title: "Account recovery", robots: { index: false, follow: false } };

/** Public landing page for requesting and confirming emailed actions. */
export default function RecoveryPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-950 p-5">
      <div className="w-full max-w-md">
        <h1 className="mb-5 text-center text-xl font-bold text-white">Stone Crusher Operations</h1>
        <AccountForm />
      </div>
    </main>
  );
}
