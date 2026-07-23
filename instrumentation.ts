/**
 * Next.js instrumentation hook — runs once at server startup before any request.
 * We seed the SQLite database here so the first API call never blocks.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureSeedData } = await import("@/lib/seed-data");
    ensureSeedData();
  }
}
