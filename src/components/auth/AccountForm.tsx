"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const actions = {
  forgot: ["Forgot password?", "Send reset link"],
  change: ["Change password", "Change password"],
  reset: ["Choose a new password", "Reset password"],
  send: ["Email verification", "Send verification link"],
  verify: ["Confirm your email", "Verify email"],
};
const field =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-blue-600";

/** Read email links only in the browser. Require an explicit confirmation before consumption. */
export function AccountForm({
  initial = "forgot",
  email,
}: {
  initial?: keyof typeof actions;
  email?: string;
}) {
  const [action, setAction] = useState(initial);
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (initial !== "forgot") return;
    /** A mail link may open in this same tab. */
    function readLink() {
      const params = new URLSearchParams(location.hash.slice(1));
      for (const key of ["reset", "verify"] as const) {
        if (params.has(key)) {
          setDone(false);
          setMessage("");
          setAction(key);
          setToken(params.get(key) ?? "");
          history.replaceState(null, "", location.pathname);
          break;
        }
      }
    }
    readLink();
    window.addEventListener("hashchange", readLink);
    return () => window.removeEventListener("hashchange", readLink);
  }, [initial]);
  const password = action === "reset" || action === "change";
  /** Send only fields for the current operation. */
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (password && fields.get("password") !== fields.get("confirm")) {
      setMessage("Passwords do not match.");
      return;
    }
    fields.delete("confirm");
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, token, ...Object.fromEntries(fields) }),
      });
      const result = await response.json();
      setMessage(result.message);
      setDone(response.ok);
    } catch {
      setMessage("Connection failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm">
      <h2 className="text-lg font-bold">{actions[action][0]}</h2>
      {email && <p className="mt-1 break-all text-sm text-slate-600">{email}</p>}
      {action === "forgot" && !done && (
        <p className="mt-2 text-sm text-slate-600">
          Enter your work email. Reset links expire after 30 minutes.
        </p>
      )}
      {!done && (
        <form onSubmit={submit} className="mt-5 space-y-4 text-sm font-medium">
          {action === "forgot" && (
            <label className="block">
              Email address
              <input className={field} name="email" type="email" autoComplete="email" required />
            </label>
          )}
          {action === "change" && (
            <label className="block">
              Current password
              <input
                className={field}
                name="current"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
          )}
          {password && (
            <>
              <label className="block">
                New password
                <input
                  className={field}
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={15}
                  required
                />
              </label>
              <p className="text-xs font-normal text-slate-600">
                Use at least 15 characters, up to 72 bytes. You’ll be signed out on all devices.
              </p>
              <label className="block">
                Confirm password
                <input
                  className={field}
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                />
              </label>
            </>
          )}
          <button
            disabled={busy}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {busy ? "Please wait…" : actions[action][1]}
          </button>
        </form>
      )}
      {message && (
        <p role="status" className={done ? "mt-4 text-sm text-green-800" : "mt-4 text-sm text-red-700"}>
          {message}
        </p>
      )}
      {(initial === "forgot" || (done && password)) && (
        <Link className="mt-5 block text-sm font-semibold text-blue-700" href="/login">
          Back to sign in
        </Link>
      )}
      {action === "reset" && !done && message && (
        <a href="/recover?request=1" className="mt-3 block text-sm text-blue-700">
          Request another link
        </a>
      )}
    </section>
  );
}
