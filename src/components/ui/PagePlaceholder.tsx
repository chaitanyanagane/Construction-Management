import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { LucideIcon } from "lucide-react";

interface PagePlaceholderProps {
  title: string;
  description: string;
  icon: LucideIcon;
  badge?: string;
  children?: React.ReactNode;
}

export function PagePlaceholder({
  title,
  description,
  icon: Icon,
  badge = "Feature Module",
  children,
}: PagePlaceholderProps) {
  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">{title}</h1>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                  {badge}
                </span>
              </div>
              <p className="text-xs text-slate-500">{description}</p>
            </div>
          </div>
        </div>

        {children || (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Icon className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-4 text-sm font-semibold text-slate-900">{title} Module</h3>
            <p className="mt-1 text-xs text-slate-500">
              Data workflows and database models for this module will connect in subsequent milestones.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
