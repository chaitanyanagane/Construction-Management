"use client";

import { OwnerSetupForm } from "./OwnerSetupForm";
import Link from "next/link";
import React, { Suspense, useEffect, useState } from "react";
import { Boxes, Lock, Mail, ArrowRight, Eye, EyeOff, AlertTriangle } from "lucide-react";
import { useSearchParams } from "next/navigation";

function LoginFormContent({ demo }: { demo: boolean }) {
  const [visible, setVisible] = useState(false);
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const currentYear = new Date().getFullYear();

  const [mode, setMode] = useState<"login" | "setup">("login");
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    fetch("/api/setup")
      .then((res) => res.json())
      .then((data: { dbConnected?: boolean; needsSetup?: boolean }) => {
        if (!active) return;
        setDbConnected(Boolean(data.dbConnected));
        if (data.needsSetup) {
          setNeedsSetup(true);
          setMode("setup");
        }
      })
      .catch(() => {
        if (active) setDbConnected(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  /** Read the submitted fields directly so password-manager autofill is included. */
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const email = String(fields.get("email") ?? "");
    const password = String(fields.get("password") ?? "");
    if (!email.trim() || password.length < 6) {
      setError("Please enter a valid work email and password.");
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        const demoAddress = !demo && email.trim().toLowerCase().endsWith("@example.test");
        setError(
          response.status === 401 && demoAddress
            ? "Demo accounts work only in the demo workspace. Use your registered work email here."
            : payload.error || "Sign in failed. Please check your credentials.",
        );
        setIsLoading(false);
        return;
      }

      const safeRedirect = /^\/(?![\\/])/.test(nextPath) ? nextPath : "/dashboard";
      // Load protected content with the new cookie, bypassing cached redirects.
      const destination = new URL(safeRedirect, window.location.origin);
      window.location.replace(
        destination.origin === window.location.origin ? destination.href : "/dashboard",
      );
    } catch {
      setError("Network error while signing in. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-between overflow-x-clip bg-[#0f172a] px-4 py-8 text-slate-100">
      <div className="my-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-500/20">
            <Boxes className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-white uppercase">
            Stone Crusher Operations
          </h1>
          <p className="mt-1 text-xs text-slate-400">Crusher Management &amp; GST Billing System</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 shadow-2xl backdrop-blur-md">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
              {mode === "setup" ? "Initial Owner Setup" : "Staff & Management Sign In"}
            </span>
            {demo && (
              <span className="rounded bg-amber-400/15 px-2 py-1 text-xs text-amber-200">
                Demo · sample data
              </span>
            )}
          </div>

          {dbConnected === false && !error && !isLoading && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                We couldn’t check sign-in availability.{" "}
                <button
                  type="button"
                  className="underline"
                  onClick={() => {
                    setDbConnected(null);
                    retry((value) => value + 1);
                  }}
                >
                  Try again
                </button>
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
            >
              {error}
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-300">
                  Email Address
                </label>
                <div className="relative mt-1">
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    className="w-full rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 pl-10 pr-12 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    placeholder="name@company.com"
                  />
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-300">
                  Password
                </label>
                <div className="relative mt-1">
                  <input
                    id="login-password"
                    name="password"
                    type={visible ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    className="w-full rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 pl-10 pr-12 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    placeholder="Enter your password"
                  />
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <button
                    type="button"
                    className="absolute right-0 top-0 p-3 text-slate-400 hover:text-white"
                    aria-label={visible ? "Hide password" : "Show password"}
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <Link
                href="/recover"
                className="block text-right text-xs font-semibold text-blue-300 hover:underline"
              >
                Forgot password?
              </Link>
              <button
                type="submit"
                disabled={isLoading}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-400 disabled:opacity-50 transition-all"
              >
                <span>{isLoading ? "Signing In..." : "Sign In to Operations"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {needsSetup && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode("setup");
                  }}
                  className="w-full text-center text-xs font-medium text-blue-400 hover:text-blue-300"
                >
                  First-time deployment? Initialize Owner Account
                </button>
              )}
            </form>
          ) : (
            <OwnerSetupForm onBack={() => setMode("login")} setError={setError} />
          )}

          <div className="mt-6 rounded-lg bg-slate-800/50 p-3 text-center border border-slate-800 text-[11px] text-slate-400">
            Authorized plant &amp; accounting personnel only. Contact your administrator for account
            access.
          </div>
        </div>
      </div>

      <footer className="mt-8 text-center text-[11px] text-slate-500">
        &copy; {currentYear} Salunkhe Stone Crusher ERP. All rights reserved.
      </footer>
    </div>
  );
}

/**
 * Client-side authentication and initial owner setup form wrapper.
 */
export function LoginClient({ demo = false }: { demo?: boolean }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0f172a] text-xs text-slate-400">
          Loading authentication...
        </div>
      }
    >
      <LoginFormContent demo={demo} />
    </Suspense>
  );
}
