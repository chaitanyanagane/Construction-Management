import { Role } from "@/lib/permissions";

export const SESSION_COOKIE_NAME = "scms_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export interface SessionTokenPayload {
  credential?: string;
  sub: string;
  name: string;
  email: string;
  organizationId: string;
  orgName: string;
  role: Role;
  iat: number;
  exp: number;
}

const DEFAULT_DEV_SECRET = "dev-only-insecure-secret-change-in-production";

function getSigningSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.length < 32 || secret.includes("your-super-secret")) {
      throw new Error(
        "Server configuration error: AUTH_SECRET must be set to a strong 32+ char secret in production."
      );
    }
    return secret;
  }
  return secret && secret.length >= 16 ? secret : DEFAULT_DEV_SECRET;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/**
 * Signs a session payload into a compact HMAC-SHA256 JWT token compatible with Edge & Node.
 */
export async function signSessionToken(
  user: Omit<SessionTokenPayload, "iat" | "exp">,
  ttlSeconds = SESSION_TTL_SECONDS
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionTokenPayload = {
    ...user,
    iat: now,
    exp: now + ttlSeconds,
  };

  const enc = new TextEncoder();
  const headerB64 = toBase64Url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payloadB64 = toBase64Url(enc.encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const key = await importHmacKey(getSigningSecret());
  const sig = await globalThis.crypto.subtle.sign("HMAC", key, enc.encode(signingInput));
  return `${signingInput}.${toBase64Url(new Uint8Array(sig))}`;
}

/**
 * Verifies an HMAC-SHA256 session token and checks expiration.
 */
export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionTokenPayload | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const [headerB64, payloadB64, sigB64] = parts;
    const key = await importHmacKey(getSigningSecret());
    const enc = new TextEncoder();
    const sigBytes = fromBase64Url(sigB64);
    const sigBuffer = sigBytes.buffer.slice(
      sigBytes.byteOffset,
      sigBytes.byteOffset + sigBytes.byteLength
    ) as ArrayBuffer;
    const valid = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      enc.encode(`${headerB64}.${payloadB64}`)
    );
    if (!valid) return null;

    const json = new TextDecoder().decode(fromBase64Url(payloadB64));
    const payload = JSON.parse(json) as SessionTokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!payload.sub || !payload.organizationId || !payload.role || payload.exp <= now) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
