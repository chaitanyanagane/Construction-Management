import { describe, it, expect } from "vitest";
import { hasPermission, assertPermission } from "@/lib/permissions";

describe("Role-Based Access Control (RBAC)", () => {
  it("grants OWNER full permissions", () => {
    expect(hasPermission("OWNER", "org:update")).toBe(true);
    expect(hasPermission("OWNER", "staff:manage")).toBe(true);
    expect(hasPermission("OWNER", "invoices:cancel")).toBe(true);
    expect(hasPermission("OWNER", "rates:update")).toBe(true);
  });

  it("restricts OPERATOR to logging diesel and reading materials", () => {
    expect(hasPermission("OPERATOR", "diesel:create")).toBe(true);
    expect(hasPermission("OPERATOR", "materials:read")).toBe(true);
    expect(hasPermission("OPERATOR", "invoices:create")).toBe(false);
    expect(hasPermission("OPERATOR", "staff:manage")).toBe(false);
    expect(hasPermission("OPERATOR", "rates:update")).toBe(false);
  });

  it("throws Error on unauthorized assertion", () => {
    expect(() => assertPermission("OPERATOR", "staff:manage")).toThrowError(
      /Unauthorized/
    );
    expect(() => assertPermission("MANAGER", "rates:update")).not.toThrow();
  });
});
