import { after, NextResponse } from "next/server";
import { accountRequest, authIncident, digest } from "@/lib/auth/security";
import { changePassword, consumeLink } from "@/lib/auth/account";
import { getSession, clearSessionCookie } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { mailConfig, sendLink } from "@/lib/auth/mail";
import { checkRateLimit } from "@/lib/auth/rateLimit";

/** Require JSON and reject cross-origin browser submissions. */
export async function POST(request: Request) {
  const reply = (message: string, status = 200) => NextResponse.json({ message }, { status });
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    (request.headers.get("sec-fetch-site") && request.headers.get("sec-fetch-site") !== "same-origin")
  )
    return reply("Invalid request.", 403);
  const parsed = accountRequest.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return reply(
      "Check your link and form details. Passwords need 15 characters and can use up to 72 bytes.",
      400,
    );
  const data = parsed.data;
  try {
    if (data.action === "reset" || data.action === "verify") {
      const ok = await consumeLink(data.token, data.action === "reset" ? data.password : undefined);
      if (!ok) return reply("This link is invalid or expired. Request a new one.", 400);
      if (data.action === "reset") await clearSessionCookie();
      return reply(
        data.action === "reset" ? "Password reset. Sign in with your new password." : "Email verified.",
      );
    }
    const session = data.action === "forgot" ? null : await getSession();
    if (data.action !== "forgot" && !session) return reply("Please sign in again.", 401);
    if (data.action === "change" && session) {
      if (!checkRateLimit("change:" + session.id, 5, 900000).allowed)
        return reply("Try again in 15 minutes.", 429);
      if (!(await changePassword(session.id, data.current, data.password)))
        return reply("Check your current password and choose a different new password.", 400);
      await clearSessionCookie();
      return reply("Password changed. Sign in again on all devices.");
    }
    const config = mailConfig();
    if (!config) return reply("Email delivery is not configured. Contact your administrator.", 503);
    // Detect a missing migration before accepting asynchronous delivery for any address.
    if (data.action === "forgot") {
      await prisma.accountSecurity.findFirst({ select: { userId: true } });
    }
    const email = data.action === "forgot" ? data.email : session!.email;
    const allowed = checkRateLimit("mail:" + data.action + ":" + digest(email), 3, 900000).allowed;
    if (data.action === "forgot") {
      if (allowed)
        after(async () => {
          try {
            await sendLink(email, "reset", config);
          } catch (error) {
            authIncident("reset-mail", error);
          }
        });
      return reply(
        "If this address belongs to an active account, you’ll receive a reset link. Check your inbox and spam folder.",
      );
    }
    if (!allowed) return reply("Try again in 15 minutes.", 429);
    await sendLink(email, "verify", config);
    return reply("Check your inbox for a verification link.");
  } catch (error) {
    const id = authIncident(data.action, error);
    return reply("Unable to complete this request. Reference " + id, 503);
  }
}
