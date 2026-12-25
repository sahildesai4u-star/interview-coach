import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_REPLIES } from "./shared";

// What the Gussa Test may cost. The call itself travels with the browser, so a call that was started once could be
// sent to us again and again. Every step that uses AI therefore first books its highest possible cost on the call's
// own row, and is refused when the call or the day has used up its share. Afterwards the real cost replaces the booking.
//
// The tally sits at the end of the row's role, "call:verma:hi#3.1.18400": 3 replies, 1 debrief, 18,400 millionths of a dollar.

const DAY = 24 * 3600 * 1000;
/** A call may still be running this long after its row was made, so the day looks back a little further than 24 hours. */
export const CALL_MS = 20 * 60_000;
const M = 1_000_000;
const env = Number(process.env.GUSSA_DAILY_USD);
/** The most the AI may cost in any 24 hours, just under ₹300. */
const DAILY = Math.round((env > 0 ? env : 3.2) * M);
/** No new calls from here on, so that calls already on the line can finish. */
const LAST_CALLS = DAILY - Math.min(DAILY / 4, M / 2);

const PER_CALL = { turn: MAX_REPLIES + 3, end: 3 }; // a few spare, for when the internet drops halfway
export type Step = keyof typeof PER_CALL;

/** Dollars per million tokens, in and out. An unknown model counts as a dear one. */
function rates(model: string): [number, number] {
  if (/haiku-5/.test(model)) return [0.1, 0.5];
  if (/haiku/.test(model)) return [1, 5];
  if (/sonnet-5/.test(model)) return [2, 10];
  if (/sonnet/.test(model)) return [3, 15];
  if (/opus/.test(model)) return [5, 25];
  return [10, 50];
}
/** Cost in millionths of a dollar. */
export const price = (model: string, input: number, output: number) => { const [i, o] = rates(model); return Math.ceil(input * i + output * o); };

type Tally = { turn: number; end: number; spent: number };
const TAIL = /#(\d+)\.(\d+)\.(\d+)$/;
export const withTally = (role: string, t: Tally = { turn: 0, end: 0, spent: 0 }) => `${role.replace(/#.*$/, "")}#${t.turn}.${t.end}.${Math.max(0, Math.round(t.spent))}`;
export function tallyOf(role: string): Tally {
  const m = TAIL.exec(role);
  return m ? { turn: +m[1], end: +m[2], spent: +m[3] } : { turn: 0, end: 0, spent: 0 };
}

/** One quick second try, because a single dropped connection should not turn a visitor away. Null when it failed twice. */
async function ask<T>(run: () => PromiseLike<{ data: T | null; error: unknown }>): Promise<{ data: T | null } | null> {
  for (let i = 0; i < 2; i++) {
    const r = await run();
    if (!r.error) return { data: r.data };
  }
  return null;
}

const ROWS = 1000; // the most the database sends back at once
/** The calls of the last day and what they have cost so far. Null when we can't tell, and then nothing new starts. */
export async function today() {
  const r = await ask(() => createAdminClient().from("guest_tries").select("role, ip_hash, created_at").like("role", "call:%").gte("created_at", new Date(Date.now() - DAY - CALL_MS).toISOString()).limit(ROWS));
  if (!r?.data || r.data.length >= ROWS) return null;
  const spent = r.data.reduce((sum, x) => sum + tallyOf(x.role).spent, 0);
  return { calls: r.data.filter((x) => Date.now() - Date.parse(x.created_at) < DAY), spent, full: spent >= LAST_CALLS };
}

/** Changes a call's tally only if nobody else changed it in between, so steps sent at the same moment are counted one by one. */
async function change(id: string, edit: (t: Tally) => Tally | null): Promise<"ok" | "no" | "down"> {
  for (let i = 0; i < 8; i++) {
    const at = await ask<{ role: string }>(() => createAdminClient().from("guest_tries").select("role").eq("id", id).maybeSingle());
    if (!at) return "down";
    const role = at.data?.role;
    const next = role?.startsWith("call:") ? edit(tallyOf(role)) : null;
    if (!role || !next) return "no";
    const done = await createAdminClient().from("guest_tries").update({ role: withTally(role, next) }).eq("id", id).eq("role", role).select("id");
    if (done.error) return "down";
    if (done.data?.length) return "ok";
    await new Promise((r) => setTimeout(r, 15 + Math.random() * 60));
  }
  return "no";
}

export type Booking = { ok: true; settle: (cost: number) => Promise<void> } | { ok: false; why: "used" | "busy" | "down" };

/** Books one AI step. `most` is the highest it can cost, in millionths of a dollar. */
export async function book(id: string, step: Step, most: number): Promise<Booking> {
  const got = await change(id, (t) => (t[step] >= PER_CALL[step] ? null : { ...t, [step]: t[step] + 1, spent: t.spent + most }));
  if (got !== "ok") return { ok: false, why: got === "down" ? "down" : "used" };
  // Read the day only after booking: whoever books last sees every booking before it, so the day can't be overspent.
  const day = await today();
  if (!day || day.spent > DAILY) {
    await change(id, (t) => ({ ...t, [step]: Math.max(0, t[step] - 1), spent: t.spent - most }));
    return { ok: false, why: day ? "busy" : "down" };
  }
  return {
    ok: true,
    settle: async (cost) => {
      if ((await change(id, (t) => ({ ...t, spent: t.spent - most + Math.max(0, cost) }))) !== "ok") console.warn("Gussa: a booking kept its highest cost");
    },
  };
}
