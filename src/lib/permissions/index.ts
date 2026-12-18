export type Role = "OWNER" | "MANAGER" | "ACCOUNTANT" | "OPERATOR";

export type Permission =
  | "dispatch:manage"
  | "org:read"
  | "org:update"
  | "materials:read"
  | "materials:create"
  | "materials:update"
  | "rates:read"
  | "rates:update"
  | "customers:read"
  | "customers:create"
  | "customers:update"
  | "invoices:read"
  | "invoices:create"
  | "invoices:cancel"
  | "payments:read"
  | "payments:create"
  | "payments:reverse"
  | "vehicles:read"
  | "vehicles:create"
  | "vehicles:update"
  | "diesel:read"
  | "diesel:create"
  | "expenses:read"
  | "expenses:create"
  | "reports:view_sales"
  | "reports:view_financial"
  | "staff:manage"
  | "audit:read";

const rolePermissions: Record<Role, Permission[]> = {
  OWNER: [
    "org:read",
    "org:update",
    "materials:read",
    "materials:create",
    "materials:update",
    "rates:read",
    "rates:update",
    "customers:read",
    "customers:create",
    "customers:update",
    "invoices:read",
    "invoices:create",
    "invoices:cancel",
    "payments:read",
    "payments:create",
    "payments:reverse",
    "vehicles:read",
    "dispatch:manage",
    "vehicles:create",
    "vehicles:update",
    "diesel:read",
    "diesel:create",
    "expenses:read",
    "expenses:create",
    "reports:view_sales",
    "reports:view_financial",
    "staff:manage",
    "audit:read",
  ],
  MANAGER: [
    "org:read",
    "materials:read",
    "materials:create",
    "materials:update",
    "rates:read",
    "rates:update",
    "customers:read",
    "customers:create",
    "customers:update",
    "invoices:read",
    "invoices:create",
    "payments:read",
    "payments:create",
    "vehicles:read",
    "dispatch:manage",
    "vehicles:create",
    "vehicles:update",
    "diesel:read",
    "diesel:create",
    "expenses:read",
    "expenses:create",
    "reports:view_sales",
  ],
  ACCOUNTANT: [
    "org:read",
    "materials:read",
    "rates:read",
    "customers:read",
    "customers:create",
    "invoices:read",
    "invoices:create",
    "payments:read",
    "payments:create",
    "payments:reverse",
    "expenses:read",
    "expenses:create",
    "reports:view_sales",
    "reports:view_financial",
  ],
  OPERATOR: ["materials:read", "rates:read", "vehicles:read", "diesel:read", "diesel:create"],
};

/**
 * Checks if a given role has the required permission.
 */
export function hasPermission(role: Role, permission: Permission): boolean {
  const allowed = rolePermissions[role];
  if (!allowed) return false;
  return allowed.includes(permission);
}

/**
 * Centralized authorization assertion that throws an Error if permission is denied.
 */
export function assertPermission(role: Role, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error(`Unauthorized: Role '${role}' lacks required permission '${permission}'.`);
  }
}
