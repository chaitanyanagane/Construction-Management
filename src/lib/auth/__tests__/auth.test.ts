import { describe, expect, it, vi, afterEach } from "vitest";
import { signSessionToken, verifySessionToken } from "../token";
import { checkRateLimit, resetRateLimit } from "../rateLimit";

describe("HMAC Session Tokens", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const sampleUser = {
    sub: "user-123",
    name: "Mayuresh Salunkhe",
    email: "owner@salunkhecrusher.com",
    organizationId: "org-1",
    orgName: "Salunkhe Stone Crusher",
    role: "OWNER" as const,
  };

  it("signs and verifies a valid session token", async () => {
    const token = await signSessionToken(sampleUser);
    const verified = await verifySessionToken(token);

    expect(verified).not.toBeNull();
    expect(verified?.sub).toBe(sampleUser.sub);
    expect(verified?.organizationId).toBe(sampleUser.organizationId);
    expect(verified?.role).toBe("OWNER");
  });

  it("rejects tampered tokens and malformed strings", async () => {
    const token = await signSessionToken(sampleUser);
    const parts = token.split(".");
    const tampered = `${parts[0]}.tamperedSignature`;

    expect(await verifySessionToken(tampered)).toBeNull();
    expect(await verifySessionToken("not-a-valid-token")).toBeNull();
    expect(await verifySessionToken("")).toBeNull();
  });

  it("rejects expired tokens", async () => {
    vi.useFakeTimers();
    const start = new Date("2026-12-06T10:00:00Z");
    vi.setSystemTime(start);

    const token = await signSessionToken(sampleUser, 60);
    expect(await verifySessionToken(token)).not.toBeNull();

    vi.setSystemTime(new Date(start.getTime() + 61 * 1000));
    expect(await verifySessionToken(token)).toBeNull();
  });
});

describe("Sliding Window Rate Limiter", () => {
  it("blocks attempts beyond the configured limit and resets cleanly", () => {
    const key = "login:127.0.0.1:test@example.com";
    resetRateLimit(key);

    for (let i = 1; i <= 5; i += 1) {
      const res = checkRateLimit(key, 5, 60_000);
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(5 - i);
    }

    const blocked = checkRateLimit(key, 5, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    resetRateLimit(key);
    const afterReset = checkRateLimit(key, 5, 60_000);
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remaining).toBe(4);
  });
});
