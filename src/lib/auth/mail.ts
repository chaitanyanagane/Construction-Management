import { prisma } from "@/lib/db/client";
import { digest, newToken } from "./security";

/** Use a trusted configured origin, never a request header. */
export function mailConfig() {
  const { RESEND_API_KEY: key, AUTH_EMAIL_FROM: from, NEXT_PUBLIC_APP_URL: base } = process.env;
  if (!key || !from || !base) return null;
  try {
    const url = new URL(base);
    if (
      url.protocol !== "https:" &&
      !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))
    )
      return null;
    return { key, from, origin: url.origin };
  } catch {
    return null;
  }
}

/** Store only a digest. The URL fragment stays out of HTTP request logs. */
export async function sendLink(
  email: string,
  kind: "reset" | "verify",
  config: NonNullable<ReturnType<typeof mailConfig>>,
) {
  const user = await prisma.user.findFirst({
    where: { email, isActive: true, memberships: { some: { isActive: true } } },
    select: { id: true, passwordHash: true },
  });
  if (!user) return;
  const token = newToken();
  const value = digest(token);
  const minutes = kind === "reset" ? 30 : 60;
  const expiry = new Date(Date.now() + minutes * 60000);
  const data =
    kind === "reset"
      ? { resetDigest: value, resetExpires: expiry }
      : { verifyDigest: value, verifyExpires: expiry };
  await prisma.accountSecurity.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...data },
    update: data,
  });
  const proof = digest(token, email, user.passwordHash);
  const link = config.origin + "/recover#" + kind + "=" + token + proof;
  const subject = kind === "reset" ? "Reset your password" : "Verify your email";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
    headers: { Authorization: "Bearer " + config.key, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: config.from,
      to: [email],
      subject: "Stone Crusher Operations · " + subject,
      text:
        subject +
        " within " +
        minutes +
        " minutes using this one-time link:\n\n" +
        link +
        "\n\nIf you didn’t request this, ignore this email.",
    }),
  });
  if (!response.ok) throw new Error("Mail delivery failed");
}
