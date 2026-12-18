"use client";

import { BalanceAlerts } from "./BalanceAlerts";
import { canVisit } from "./navigation";
import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, X, Bell, User, Calendar, LogOut, ChevronDown, Settings, UserCheck } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface HeaderProps {
  onToggleSidebar: () => void;
  isSidebarOpen?: boolean;
  orgName?: string;
  userName?: string;
  userRole?: string;
}

/**
 * Top industrial app header with organization identity, business timezone date,
 * interactive notifications popover, and authenticated user dropdown menu.
 */
export function Header({
  onToggleSidebar,
  isSidebarOpen = false,
  orgName = "Salunkhe Stone Crusher",
  userName = "Mayuresh Salunkhe",
  userRole = "OWNER",
}: HeaderProps) {
  const router = useRouter();
  const [showAlerts, setShowAlerts] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentDate = formatDate(new Date());

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowAlerts(false);
        setShowUserMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header
      ref={containerRef}
      className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-2 border-b border-teal-200 bg-teal-50/95 px-4 backdrop-blur-sm shadow-xs lg:px-8 print:hidden"
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 lg:hidden shrink-0"
          aria-label={isSidebarOpen ? "Close mobile menu" : "Open mobile menu"}
          aria-expanded={isSidebarOpen}
          aria-controls="mobile-navigation-drawer"
        >
          {isSidebarOpen ? <X className="h-4 w-4 shrink-0" /> : <Menu className="h-4 w-4 shrink-0" />}
          <span className="hidden xs:inline sm:inline">Menu</span>
        </button>

        <div className="flex flex-col min-w-0">
          <span className="text-sm font-bold tracking-tight text-teal-950 md:text-base truncate">
            {orgName}
          </span>
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-500 min-w-0">
            <span className="flex items-center gap-1 truncate">
              <Calendar className="h-3 w-3 shrink-0" />
              {currentDate} (IST)
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Notifications Popover */}
        {canVisit(userRole, "/invoices") && (
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowAlerts((prev) => !prev);
                setShowUserMenu(false);
              }}
              className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              aria-label="View notifications"
              aria-expanded={showAlerts}
            >
              <Bell className="h-5 w-5" />
            </button>

            {showAlerts && <BalanceAlerts close={() => setShowAlerts(false)} />}
          </div>
        )}

        <div className="h-6 w-px bg-slate-200" />

        {/* Interactive User Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowUserMenu((prev) => !prev);
              setShowAlerts(false);
            }}
            className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 hover:bg-slate-100 transition-colors"
            aria-label="User menu"
            aria-expanded={showUserMenu}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-semibold border border-blue-200">
              <User className="h-4 w-4" />
            </div>
            <div className="hidden flex-col text-left md:flex">
              <span className="text-xs font-semibold text-slate-900 leading-tight">{userName}</span>
              <span className="text-[10px] font-bold tracking-wide text-blue-600 uppercase">{userRole}</span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:block" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden text-xs">
              <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
                <div className="font-bold text-slate-900">{userName}</div>
                <div className="text-[11px] font-semibold text-blue-600 uppercase mt-0.5">
                  Role: {userRole}
                </div>
              </div>
              <div className="p-1.5 space-y-0.5">
                <Link
                  href="/account"
                  onClick={() => setShowUserMenu(false)}
                  className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                >
                  Account security
                </Link>
                {canVisit(userRole, "/settings") && (
                  <Link
                    href="/settings"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
                  >
                    <Settings className="h-3.5 w-3.5 text-slate-400" />
                    <span>Business Settings</span>
                  </Link>
                )}
                {canVisit(userRole, "/staff") && (
                  <Link
                    href="/staff"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
                  >
                    <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                    <span>Staff &amp; Permissions</span>
                  </Link>
                )}
                <div className="my-1 border-t border-slate-100" />
                <button
                  onClick={async () => {
                    setShowUserMenu(false);
                    try {
                      await fetch("/api/auth/logout", { method: "POST" });
                    } catch {
                      // Ignore network errors and proceed to login screen
                    }
                    router.push("/login");
                    router.refresh();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-rose-600 font-semibold hover:bg-rose-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
