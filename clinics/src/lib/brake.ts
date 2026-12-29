import "server-only";
import crypto from "node:crypto";
import { secretFor } from "./keys";
import { keys, remove, update } from "./store";

// Daily limits that hold on every server at once. The memory of one server (allow() in session.ts) stops quick bursts; this stops
// someone who spreads them. Kept is only a count under a scrambled name that changes every day, never an address, for two days at most.
const today = () => new Date().toISOString().slice(0, 10);
/** Counts one more for `who` today. False once more than `most` came. A crowd of requests at the same moment is turned away; if storage itself fails, nobody is. */
export async function brake(what: string, who: string, most: number): Promise<boolean> {
  const day = today(), name = crypto.createHmac("sha256", secretFor("brake")).update(`${day}:${what}:${who}`).digest("hex").slice(0, 32);
  let over = false;
  await update<{ n: number }>(`brake/${day}-${name}`, (x) => { over = x.n >= most; return over ? null : { n: x.n + 1 }; }, () => ({ n: 0 })).catch((e: Error) => { over = /^Busy/.test(e.message); });
  return !over;
}
export async function sweepBrakes() { const day = today(); for (const k of (await keys("brake/")).slice(0, 3000)) if (k.slice(6, 16) < day) await remove(k); }
