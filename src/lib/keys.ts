import "server-only";
import crypto from "node:crypto";
import { ON_NETLIFY, TEST } from "./config";

// Test copies sign with a key of their own, so nothing made there counts on the real site.
let key: Buffer | null = null;
function secret() {
  if (key) return key;
  const own = (process.env.APP_SECRET || "").trim();
  // A test copy may borrow its storage key as the seed; the real site must have its own secret.
  const seed = own || (TEST ? process.env.BLOB_READ_WRITE_TOKEN || (ON_NETLIFY ? "" : "local-only") : "");
  if (!seed) throw new Error("APP_SECRET is not set");
  return (key = crypto.createHash("sha256").update(`${TEST ? "clinics-test" : "clinics"}:${seed}`).digest());
}
export const secretFor = (use: string) => crypto.createHmac("sha256", secret()).update(`key:${use}`).digest();
export const sign = (text: string) => crypto.createHmac("sha256", secret()).update(text).digest("base64url");
export const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
export const emailKey = (email: string) => crypto.createHmac("sha256", secret()).update(`e:${email.toLowerCase()}`).digest("hex").slice(0, 32);
