import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, Lock, Mail, User } from "lucide-react";

interface Props {
  onBack: () => void;
  setError: (message: string | null) => void;
}

/** Collect business details only while the first owner is being created. */
export function OwnerSetupForm({ onBack, setError }: Props) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [gstin, setGstin] = useState("");

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgName: organizationName,
          gstin: gstin.trim().toUpperCase(),
          address: address.trim(),
          phone: phone.trim(),
          orgEmail: email.trim(),
          ownerName,
          ownerEmail: email.trim(),
          ownerPassword: password,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setError(payload.error || "Failed to initialize owner workspace.");
        setIsLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error during initial setup.");
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSetup} className="space-y-3.5">
      <div>
        <label className="block text-xs font-semibold text-slate-300">Business / Plant Name</label>
        <div className="relative mt-1">
          <input
            type="text"
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 pl-10 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-hidden"
            placeholder="Salunkhe Stone Crusher"
          />
          <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-300">Owner Full Name</label>
        <div className="relative mt-1">
          <input
            type="text"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 pl-10 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-hidden"
            placeholder="Mayuresh Salunkhe"
          />
          <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-300">Plant Phone</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-hidden"
            placeholder="9822012345"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-300">GSTIN</label>
          <input
            type="text"
            value={gstin}
            onChange={(e) => setGstin(e.target.value.toUpperCase())}
            maxLength={15}
            required
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs uppercase text-white focus:border-blue-500 focus:outline-hidden"
            placeholder="27AAACS1234F1Z5"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-300">Plant Address</label>
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          required
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-hidden"
          placeholder="Gat No. 142, Quarry Road, Pune"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-300">Owner Email</label>
        <div className="relative mt-1">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 pl-10 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-hidden"
            placeholder="owner@company.com"
          />
          <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-300">
          Owner Password (min 10 characters)
        </label>
        <div className="relative mt-1">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={10}
            className="w-full rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 pl-10 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-hidden"
            placeholder="Create a strong password"
          />
          <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        </div>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-md hover:bg-emerald-500 disabled:opacity-50 transition-all"
      >
        <span>{isLoading ? "Creating Organization..." : "Create Owner Account & Launch"}</span>
        <ArrowRight className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => {
          setError(null);
          onBack();
        }}
        className="w-full text-center text-xs font-medium text-slate-400 hover:text-slate-200"
      >
        Back to Sign In
      </button>
    </form>
  );
}
