import "server-only";

// Best-effort request limiter kept in the server's memory. On Vercel each warm instance keeps its own
// count, so this stops bursts and scripted floods from one client but is not a hard global cap
// (the per-user quotas and credits in the database remain the real limits on paid features).
type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();

export function clientIp(request: Request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  return (fwd.split(",")[0] || request.headers.get("x-real-ip") || "unknown").trim().slice(0, 64);
}

/** Returns true when the caller is within `limit` requests per `windowSec` seconds for this key. */
export function allow(key: string, limit: number, windowSec: number) {
  const now = Date.now();
  if (buckets.size > 5000) for (const [k, b] of buckets) if (b.reset <= now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.reset <= now) {
    buckets.set(key, { count: 1, reset: now + windowSec * 1000 });
    return true;
  }
  b.count += 1;
  return b.count <= limit;
}

export const tooMany = () =>
  new Response(JSON.stringify({ error: "Too many requests. Please wait a minute and try again." }), { status: 429, headers: { "Content-Type": "application/json", "Retry-After": "60" } });
