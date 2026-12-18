import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";

/**
 * Returns the currently authenticated user session or 401.
 */
export async function GET(): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ user: session });
}
