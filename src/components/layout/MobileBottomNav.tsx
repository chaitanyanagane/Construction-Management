"use client";

import { canVisit } from "./navigation";
import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CreditCard,
  Users,
  Boxes,
  Truck,
  PercentSquare,
  Receipt,
  Fuel,
  FileSpreadsheet,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileBottomNavProps {
  userRole: string;
  isMenuOpen: boolean;
  onToggleMenu: () => void;
}

const shortcuts = {
  home: { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  invoices: { label: "Invoices", href: "/invoices", icon: Receipt },
  payments: { label: "Payments", href: "/payments", icon: CreditCard },
  customers: { label: "Customers", href: "/customers", icon: Users },
  reports: { label: "Reports", href: "/reports", icon: FileSpreadsheet },
  diesel: { label: "Diesel", href: "/diesel", icon: Fuel },
  materials: { label: "Materials", href: "/materials", icon: Boxes },
  vehicles: { label: "Vehicles", href: "/vehicles", icon: Truck },
  rates: { label: "Rates", href: "/rates", icon: PercentSquare },
};

/**
 * Fixed bottom mobile navigation bar for single-thumb access on phones and tablets.
 */
export function MobileBottomNav({ userRole, isMenuOpen, onToggleMenu }: MobileBottomNavProps) {
  const pathname = usePathname();
  const { home, invoices, payments, customers, reports, diesel, materials, vehicles, rates } = shortcuts;
  const links = (
    userRole === "OPERATOR"
      ? [diesel, vehicles, materials, rates]
      : [home, invoices, payments, userRole === "ACCOUNTANT" ? customers : reports]
  ).filter((item) => canVisit(userRole, item.href));

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 pb-[env(safe-area-inset-bottom)] z-30 border-t border-slate-200 bg-white/95 backdrop-blur-sm lg:hidden print:hidden"
    >
      <div className="grid grid-cols-5 h-14 max-w-full">
        {links.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(`${item.href}/`));

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors min-w-0 px-1",
                isActive ? "text-blue-600" : "text-slate-500 hover:text-slate-900",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onToggleMenu}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label={isMenuOpen ? "Close mobile menu" : "Open mobile menu"}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors min-w-0 px-1",
            isMenuOpen ? "text-blue-600" : "text-slate-600 hover:text-slate-900",
          )}
        >
          {isMenuOpen ? <X className="h-4 w-4 shrink-0" /> : <Menu className="h-4 w-4 shrink-0" />}
          <span className="truncate">Menu</span>
        </button>
      </div>
    </nav>
  );
}
