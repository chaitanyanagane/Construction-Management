import { hasPermission, type Permission, type Role } from "@/lib/permissions";

const permissions: Record<string, Permission> = {
  "/production": "materials:read",
  "/dispatch": "dispatch:manage",
  "/closing": "reports:view_financial",
  "/tank": "diesel:read",
  "/dashboard": "reports:view_sales",
  "/invoices": "invoices:read",
  "/materials": "materials:read",
  "/rates": "rates:read",
  "/customers": "customers:read",
  "/payments": "payments:read",
  "/vehicles": "vehicles:read",
  "/diesel": "diesel:read",
  "/reports/daily-diesel": "diesel:read",
  "/reports/monthly-diesel": "diesel:read",
  "/expenses": "expenses:read",
  "/reports": "reports:view_sales",
  "/staff": "staff:manage",
  "/settings": "org:read",
  "/audit-logs": "audit:read",
};

/** Use the same permission names as the underlying server actions. */
export function canVisit(role: string, href: string) {
  return hasPermission(role as Role, permissions[href]);
}
