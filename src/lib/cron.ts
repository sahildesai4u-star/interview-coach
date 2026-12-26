import "server-only";
import { timingSafeEqual } from "node:crypto";
import { same, sign } from "@/lib/second";

const HOUR = 3600_000;

/** The mark an admin's "Run now" carries. */
export const runMark = (now = Date.now()) => `${now}.${sign("run-job", String(now))}`;

/**
 * Lets a daily job run only for Vercel's scheduler (see vercel.json).
 * With CRON_SECRET set, Vercel sends it with every scheduled call and nothing else is accepted.
 * Otherwise only the scheduler's own calls near the due time run (Vercel may start a daily job up to an hour late).
 */
export function cronAllowed(request: Request, hourUtc: number, minuteUtc: number, now = new Date()) {
  // "Run now" in the admin calls the job from inside the server with a mark that lasts one minute.
  const mark = request.headers.get("x-proveo-run") || "", [at, mac] = mark.split(".");
  if (at && mac && Math.abs(now.getTime() - Number(at)) < 60_000 && same(sign("run-job", at), mac)) return true;
  const secret = (process.env.CRON_SECRET || "").trim();
  if (secret) {
    const a = Buffer.from(request.headers.get("authorization") || "");
    const b = Buffer.from(`Bearer ${secret}`);
    return a.length === b.length && timingSafeEqual(a, b);
  }
  if (!(request.headers.get("user-agent") || "").startsWith("vercel-cron/")) return false;
  const due = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hourUtc, minuteUtc);
  const late = now.getTime() - due;
  return late >= -HOUR / 2 && late <= 3 * HOUR;
}
