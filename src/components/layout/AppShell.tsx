"use client";

import React, { useState } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";

interface AppShellProps {
  children: React.ReactNode;
  orgName?: string;
  userName?: string;
  userRole?: string;
}

/**
 * Responsive application shell combining Dark Navy Sidebar, Top Header, Footer, and Mobile Menu.
 */
export function AppShell({
  children,
  orgName = "Salunkhe Stone Crusher",
  userName = "Mayuresh Salunkhe",
  userRole = "OWNER",
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#f1f5f9] text-slate-900 print:bg-white">
      <Sidebar
        userRole={userRole}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        orgName={orgName}
      />

      <div className="flex min-h-screen min-w-0 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pl-64 lg:pb-0 print:pb-0 print:pl-0">
        <Header
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          isSidebarOpen={sidebarOpen}
          orgName={orgName}
          userName={userName}
          userRole={userRole}
        />

        <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 p-4 sm:p-6 lg:p-8 print:max-w-none print:p-0">
          {children}
        </main>

        <Footer userRole={userRole} orgName={orgName} />
      </div>

      <MobileBottomNav
        userRole={userRole}
        isMenuOpen={sidebarOpen}
        onToggleMenu={() => setSidebarOpen((prev) => !prev)}
      />
    </div>
  );
}
