/** Allow a sleeping Neon compute to start. Preserve explicit connection settings. */
export function databaseUrl(value = process.env.DATABASE_URL) {
  if (!value) return value;
  try {
    const url = new URL(value);
    if (!url.hostname.endsWith(".neon.tech") || url.searchParams.has("connect_timeout")) return value;
    url.searchParams.set("connect_timeout", "15");
    return url.href;
  } catch {
    return value;
  }
}

/** Retry a transient Prisma connection failure once. Only use for read-only queries. */
export async function readWithReconnect<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (error) {
    const failure = error as { code?: string; errorCode?: string };
    const code = failure?.errorCode ?? failure?.code;
    if (!code || !["P1001", "P1002", "P1017", "P2024"].includes(code)) throw error;
    await new Promise((resolve) => setTimeout(resolve, 350));
    return read();
  }
}
