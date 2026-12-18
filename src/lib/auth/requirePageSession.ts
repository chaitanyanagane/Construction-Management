import { redirect } from "next/navigation";
import { getSession, type SessionUser } from "@/lib/auth/session";

/**
 * Ensures an authenticated session exists on private Server Component pages,
 * redirecting unauthenticated requests to /login.
 */
export async function requirePageSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}
