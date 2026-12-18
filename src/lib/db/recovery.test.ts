import { describe, expect, it, vi } from "vitest";
import { databaseUrl, readWithReconnect } from "./recovery";

describe("database recovery", () => {
  it("allows Neon to wake without overriding configured timeouts", () => {
    const url = "postgresql://demo.neon.tech/db?sslmode=require";
    expect(databaseUrl(url)).toBe(url + "&connect_timeout=15");
    expect(databaseUrl(url + "&connect_timeout=4")).toBe(url + "&connect_timeout=4");
    expect(databaseUrl("postgresql://localhost/db")).toBe("postgresql://localhost/db");
  });

  it("recovers from an initialization timeout", async () => {
    const read = vi.fn().mockRejectedValueOnce({ errorCode: "P1001" }).mockResolvedValue(1);
    await expect(readWithReconnect(read)).resolves.toBe(1);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["P1017", 2],
    ["P1000", 1],
    ["P2021", 1],
  ] as const)("limits attempts for %s", async (code, attempts) => {
    const read = vi.fn().mockRejectedValue({ code });
    await expect(readWithReconnect(read)).rejects.toEqual({ code });
    expect(read).toHaveBeenCalledTimes(attempts);
  });
});
