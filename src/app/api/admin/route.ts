import crypto from "node:crypto";
import { same } from "@/lib/session";
import { ON_NETLIFY, TEST } from "@/lib/config";
import { answer } from "@/lib/admin";

// The shared admin panel lives in the interview app. It reaches this app only from server to server, and every request
// carries a signature made with a key that both servers hold. There is no page here and no cookie counts.
export const maxDuration = 300;
const KEY = () => {
  const own = (process.env.CLINICS_ADMIN_KEY || "").trim();
  if (own.length >= 32) return own;
  // On a test copy both apps are built from one project, so they share a setting that can seed the key.
  // Without that setting there is no key at all, except on a developer's own machine.
  const seed = process.env.BLOB_READ_WRITE_TOKEN || (process.env.VERCEL || ON_NETLIFY ? "" : "local-only");
  return TEST && seed ? crypto.createHash("sha256").update(`admin-link:${seed}`).digest("hex") : "";
};
const seen = new Map<string, number>();

export async function POST(req: Request) {
  const key = KEY(), body = await req.text(), now = Date.now();
  const at = Number(req.headers.get("x-admin-at")), once = req.headers.get("x-admin-once") || "", mac = req.headers.get("x-admin-sign") || "";
  const right = key && body.length < 60_000 && Math.abs(now - at) < 60_000 && /^[a-f0-9]{32}$/.test(once) && same(crypto.createHmac("sha256", key).update(`${at}.${once}.${body}`).digest("hex"), mac);
  for (const [k, t] of seen) if (now - t > 120_000) seen.delete(k);
  if (!right || seen.has(once)) return new Response("Not found", { status: 404 });
  seen.set(once, now);
  try {
    const r = await answer(JSON.parse(body) as Record<string, unknown>);
    return Response.json(r, { status: "error" in r ? 409 : 200, headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("Admin request", (e as Error).message);
    return Response.json({ error: "The website builder couldn't do this just now. Please try again." }, { status: 500 });
  }
}
