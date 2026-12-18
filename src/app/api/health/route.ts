import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { isDatabaseConnectionError } from "@/lib/db/errors";

/**
 * Reports service and database connectivity status without exposing secrets.
 */
export async function GET(): Promise<NextResponse> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const isConnErr = isDatabaseConnectionError(error);
    return NextResponse.json(
      {
        ok: false,
        database: isConnErr ? "disconnected" : "error",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
