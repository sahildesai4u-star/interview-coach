import "server-only";
import crypto from "node:crypto";
import { cache } from "react";
import type { Overview, SiteFull } from "@/lib/websites-types";

// The Websites tab's line to the website builder, a separate app with its own records. Every request is signed and
// lives for one minute. Nothing here is ever called from a browser.

const base = () => (process.env.CLINICS_ADMIN_URL || process.env.CLINICS_INTERNAL_URL || (process.env.NODE_ENV !== "production" ? "http://localhost:4010" : "")).replace(/\/$/, "");
const key = () => {
  const own = (process.env.CLINICS_ADMIN_KEY || "").trim();
  if (own.length >= 32) return own;
  return process.env.VERCEL_ENV !== "production" ? crypto.createHash("sha256").update(`admin-link:${process.env.BLOB_READ_WRITE_TOKEN || "local-only"}`).digest("hex") : "";
};
export const linked = () => Boolean(base() && key());

export async function web<T>(body: { act: string } & Record<string, unknown>): Promise<T | { error: string }> {
  if (!linked()) return { error: "The website builder isn't connected to this admin yet." };
  const text = JSON.stringify(body), at = Date.now(), once = crypto.randomBytes(16).toString("hex");
  const mac = crypto.createHmac("sha256", key()).update(`${at}.${once}.${text}`).digest("hex");
  try {
    const r = await fetch(`${base()}/api/admin`, { method: "POST", body: text, cache: "no-store", signal: AbortSignal.timeout(20_000), headers: { "content-type": "application/json", "x-admin-at": String(at), "x-admin-once": once, "x-admin-sign": mac } });
    if (r.status === 404) return { error: "The website builder didn't accept this admin's key." };
    return (await r.json()) as T | { error: string };
  } catch (e) {
    console.error("Website builder", (e as Error).message);
    return { error: "The website builder didn't answer. Its sites are not affected. Please try again in a minute." };
  }
}
/** Everything the lists and counts need, asked for once per page. */
export const overview = cache(() => web<Overview>({ act: "overview" }));
export const oneSite = cache((id: string) => web<SiteFull>({ act: "site", id }));
