import "server-only";

// Best-effort request limiter kept in the server's memory. On Vercel each warm instance keeps its own
// count, so this stops bursts and scripted floods from one client but is not a hard global cap
// (the per-user quotas and credits in the database remain the real limits on paid features).
type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();

/** The visitor's IP as Vercel's edge reports it (headers Vercel sets itself, preferred over the client-supplied chain). */
export function clientIp(request: Request) {
  const h = request.headers;
  const v = h.get("x-vercel-forwarded-for") || h.get("x-real-ip") || (h.get("x-forwarded-for") || "").split(",")[0] || "unknown";
  return v.split(",")[0].trim().slice(0, 64);
}

const MAX_KEYS = 10000;

/** Returns true when the caller is within `limit` requests per `windowSec` seconds for this key. */
export function allow(key: string, limit: number, windowSec: number) {
  const now = Date.now();
  if (buckets.size > MAX_KEYS / 2) for (const [k, b] of buckets) if (b.reset <= now) buckets.delete(k);
  // Hard cap: under a flood of distinct keys, drop the oldest entries (a Map keeps insertion order).
  if (buckets.size >= MAX_KEYS) {
    let drop = buckets.size - MAX_KEYS + 1000;
    for (const k of buckets.keys()) {
      if (drop-- <= 0) break;
      buckets.delete(k);
    }
  }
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
