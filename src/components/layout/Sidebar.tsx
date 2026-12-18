"use client";

import { canVisit } from "./navigation";
import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardCheck,
  Route,
  Gauge,
  Boxes,
  PercentSquare,
  Receipt,
  Users,
  CreditCard,
  Truck,
  Fuel,
  FileSpreadsheet,
  WalletCards,
  UserCheck,
  Settings,
  History,
  X,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  userRole: string;
  isOpen: boolean;
  onClose: () => void;
  orgName?: string;
}

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Materials", href: "/materials", icon: Boxes },
  { label: "Production & stock", href: "/production", icon: Boxes },
  { label: "Rates", href: "/rates", icon: PercentSquare },
  { label: "Invoices", href: "/invoices", icon: Receipt },
  { label: "Customers", href: "/customers", icon: Users },
  { label: "Payments", href: "/payments", icon: CreditCard },
  { label: "Trips & challans", href: "/dispatch", icon: Route },
  { label: "Daily closing", href: "/closing", icon: ClipboardCheck },
  { label: "Tank reconciliation", href: "/tank", icon: Gauge },
  { label: "Vehicles", href: "/vehicles", icon: Truck },
  { label: "Diesel Logs", href: "/diesel", icon: Fuel },
  { label: "Daily Diesel", href: "/reports/daily-diesel", icon: Fuel },
  { label: "Monthly Diesel", href: "/reports/monthly-diesel", icon: Fuel },
  { label: "Expenses", href: "/expenses", icon: WalletCards },
  { label: "Reports", href: "/reports", icon: FileSpreadsheet },
  { label: "Staff & Roles", href: "/staff", icon: UserCheck },
  { label: "Settings", href: "/settings", icon: Settings },
  { label: "Audit Logs", href: "/audit-logs", icon: History },
];

/**
 * Determines the single most-specific matching nav href for the current pathname
 * so nested routes like /reports/daily-diesel do not highlight /reports.
 */
function getActiveHref(pathname: string | null): string | null {
  if (!pathname) return null;
  let bestMatch: string | null = null;
  for (const item of navItems) {
    const exact = pathname === item.href;
    const prefix = item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`);
    if ((exact || prefix) && (!bestMatch || item.href.length > bestMatch.length)) {
      bestMatch = item.href;
    }
  }
  return bestMatch;
}

/**
 * Dark Navy Industrial Sidebar with active blue highlights and responsive mobile drawer.
 */
export function Sidebar({ userRole, isOpen, onClose, orgName = "SALUNKHE CRUSHER" }: SidebarProps) {
  const pathname = usePathname();
  const activeHref = getActiveHref(pathname);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs transition-opacity lg:hidden print:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        id="mobile-navigation-drawer"
        aria-label="Primary navigation"
        className={cn(
          "fixed top-0 bottom-0 left-0 z-50 flex w-64 max-w-[85vw] flex-col bg-[#0f172a] text-slate-200 shadow-xl transition-transform duration-300 ease-in-out lg:translate-x-0 print:hidden",
          isOpen ? "translate-x-0" : "invisible lg:visible -translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-teal-800 bg-teal-950 px-4 gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 font-bold text-white shadow-md shadow-blue-500/20">
              <Boxes className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-xs font-bold tracking-wider text-white uppercase truncate leading-tight">
                {orgName}
              </span>
              <p className="text-[11px] text-slate-400 font-medium truncate">Stone Crusher ERP</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden shrink-0"
            aria-label="Close mobile menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-3 pb-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            Management &amp; Operations
          </div>
          {navItems
            .filter((item) => canVisit(userRole, item.href))
            .map((item) => {
              const Icon = item.icon;
              const isActive = activeHref === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onClose()}
                  className={cn(
                    "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-blue-600 text-white font-semibold shadow-xs"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      isActive ? "text-white" : "text-slate-400 group-hover:text-white",
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
        </nav>

        <div className="border-t border-slate-800 p-3 bg-[#0a0f1d]">
          <div className="flex items-center gap-2 rounded-md bg-slate-900/80 px-3 py-2 border border-slate-800 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-200 truncate">Crusher ERP v1.0</p>
              <p className="text-[10px] text-slate-400 truncate">GST Tax Engine Ready</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
