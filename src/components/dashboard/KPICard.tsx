import React from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type KPITheme = "blue" | "green" | "orange" | "purple" | "indigo";

interface KPICardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  theme: KPITheme;
  trend?: {
    value: string;
    isPositive: boolean;
  };
}

const themeStyles: Record<
  KPITheme,
  {
    border: string;
    bgIcon: string;
    textIcon: string;
  }
> = {
  blue: {
    border: "border-blue-200 hover:border-blue-400",
    bgIcon: "bg-blue-50",
    textIcon: "text-blue-600",
  },
  green: {
    border: "border-emerald-200 hover:border-emerald-400",
    bgIcon: "bg-emerald-50",
    textIcon: "text-emerald-600",
  },
  orange: {
    border: "border-amber-200 hover:border-amber-400",
    bgIcon: "bg-amber-50",
    textIcon: "text-amber-600",
  },
  purple: {
    border: "border-purple-200 hover:border-purple-400",
    bgIcon: "bg-purple-50",
    textIcon: "text-purple-600",
  },
  indigo: {
    border: "border-indigo-200 hover:border-indigo-400",
    bgIcon: "bg-indigo-50",
    textIcon: "text-indigo-600",
  },
};

/**
 * KPI Metric Card with industrial color theming and consistent vertical alignment.
 */
export function KPICard({
  title,
  value,
  subtitle,
  icon: Icon,
  theme,
  trend,
}: KPICardProps) {
  const styles = themeStyles[theme];

  return (
    <div
      className={cn(
        "relative flex h-full flex-col justify-between overflow-hidden rounded-xl bg-white p-4 sm:p-5 shadow-xs border transition-all duration-200 hover:shadow-md",
        styles.border
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </span>
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
              styles.bgIcon
            )}
          >
            <Icon className={cn("h-4 w-4", styles.textIcon)} />
          </div>
        </div>

        <div className="mt-2.5">
          <div className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 truncate">
            {value}
          </div>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
      </div>

      {trend && (
        <div className="mt-3 flex items-center gap-1.5 text-xs font-medium pt-2 border-t border-slate-100">
          <span
            className={cn(
              "rounded px-1.5 py-0.5 text-[11px]",
              trend.isPositive
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-700"
            )}
          >
            {trend.value}
          </span>
          <span className="text-slate-400 text-[11px]">vs previous cycle</span>
        </div>
      )}
    </div>
  );
}
