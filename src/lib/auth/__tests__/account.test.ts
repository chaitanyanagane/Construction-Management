import { afterEach, describe, expect, it, vi } from "vitest";
import { accountRequest, authIncident, digest, newToken } from "../security";
import { mailConfig, sendLink } from "../mail";
import { consumeLink } from "../account";

const mocks = vi.hoisted(() => ({
  lookup: vi.fn(),
  save: vi.fn(),
  read: vi.fn(),
  transaction: vi.fn(),
}));
vi.mock("@/lib/db/client", () => ({
  prisma: {
    user: { findFirst: mocks.lookup },
    accountSecurity: { upsert: mocks.save, findUnique: mocks.read },
    $transaction: mocks.transaction,
  },
}));
vi.mock("../session", () => ({ hashPassword: vi.fn(), verifyPassword: vi.fn() }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("account security", () => {
  it("enforces the bcrypt byte limit including multibyte input", () => {
    const change = (password: string) =>
      accountRequest.safeParse({ action: "change", current: "old", password }).success;
    expect(change("short")).toBe(false);
    expect(change("x".repeat(72))).toBe(true);
    expect(change("🔐".repeat(19))).toBe(false);
  });

  it("requires a secure remote email origin", () => {
    vi.stubEnv("RESEND_API_KEY", "test");
    vi.stubEnv("AUTH_EMAIL_FROM", "test@example.test");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://erp.example.test");
    expect(mailConfig()).toBeNull();
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://erp.example.test/base");
    expect(mailConfig()?.origin).toBe("https://erp.example.test");
  });

  it("does not log an error message or arbitrary codes", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const id = authIncident("lookup", { message: "sensitive", code: "sensitive" });
    expect(JSON.stringify(log.mock.calls)).toContain(id);
    expect(JSON.stringify(log.mock.calls)).not.toContain("sensitive");
  });

  it("only delivers a secret in the fragment and only stores its digest", async () => {
    mocks.lookup.mockResolvedValue({ id: "user", passwordHash: "credential" });
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetch);
    await sendLink("user@example.test", "reset", {
      key: "test",
      from: "example",
      origin: "https://example.test",
    });
    const link = new URL(JSON.parse(fetch.mock.calls[0][1].body).text.split("\n\n")[1]);
    const token = link.hash.split("=")[1];
    expect(link.search).toBe("");
    expect(token).toHaveLength(128);
    const stored = mocks.save.mock.calls[0][0].create;
    expect(stored.resetDigest).toBe(digest(token.slice(0, 64)));
    expect(JSON.stringify(stored)).not.toContain(token.slice(0, 64));
  });

  it.each(["expired", "email changed", "password changed", "disabled"])(
    "rejects a link when %s",
    async (reason) => {
      const token = newToken();
      const link = token + digest(token, "user@example.test", "hash");
      mocks.read.mockResolvedValue({
        verifyExpires: new Date(Date.now() + (reason === "expired" ? -60000 : 60000)),
        user: {
          id: "one",
          isActive: reason !== "disabled",
          email: reason === "email changed" ? "new@example.test" : "user@example.test",
          passwordHash: reason === "password changed" ? "new" : "hash",
        },
      });
      expect(await consumeLink(link)).toBe(false);
      expect(mocks.transaction).not.toHaveBeenCalled();
    },
  );
});
