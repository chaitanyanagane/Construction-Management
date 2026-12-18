import { canVisit } from "./navigation";
import React from "react";
import Link from "next/link";

interface FooterProps {
  userRole: string;
  orgName?: string;
}

const footerLinks = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Invoices", href: "/invoices" },
  { label: "Diesel Logs", href: "/diesel" },
  { label: "Reports", href: "/reports" },
  { label: "Settings", href: "/settings" },
];

/**
 * Application footer with dynamic copyright year and verified operational links.
 */
export function Footer({ userRole, orgName = "Salunkhe Stone Crusher" }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white/80 px-4 py-4 text-xs text-slate-500 lg:px-8 print:hidden">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-[11px] text-slate-500">
          &copy; {currentYear} {orgName}. All rights reserved.
        </p>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {footerLinks
            .filter(({ href }) => canVisit(userRole, href))
            .map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[11px] font-medium text-slate-600 hover:text-blue-600 transition-colors"
              >
                {link.label}
              </Link>
            ))}
        </nav>
      </div>
    </footer>
  );
}
