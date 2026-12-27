import "server-only";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// The admin's own records: what the AI cost, which emails went out, how the daily jobs did, and what went wrong.
// Writing them never slows a visitor down and never breaks what they are doing.

export function later(f: () => PromiseLike<unknown>) {
  const run = async () => { try { await f(); } catch (e) { console.error("Admin record not kept", (e as Error).message); } };
  try { after(run); } catch { void run(); }
}

/** Dollars per million tokens, in and out. An unknown model counts as a dear one. */
export function rates(model: string): [number, number] {
  if (/haiku-5/.test(model)) return [0.1, 0.5];
  if (/haiku/.test(model)) return [1, 5];
  if (/sonnet-5/.test(model)) return [2, 10];
  if (/sonnet/.test(model)) return [3, 15];
  if (/opus/.test(model)) return [5, 25];
  return [10, 50];
}
export const micro = (model: string, input: number, output: number) => { const [i, o] = rates(model); return Math.ceil(input * i + output * o); };

export function noteAi(u: { feature: string; model: string; input: number; output: number; ms: number; ok: boolean; micro?: number }) {
  later(() => createAdminClient().from("ai_usage").insert({ side: "interviews", ...u, micro: u.micro ?? micro(u.model, u.input, u.output) }));
}
/** `side` is the admin tab that lists it: Studio's own emails go under Websites. */
export function noteEmail(e: { side?: "interviews" | "websites"; kind: string; to: string; subject: string; status: "sent" | "failed" | "not_configured"; ref?: string | null }) {
  later(() => createAdminClient().from("email_log").insert({ side: e.side || "interviews", kind: e.kind, to_email: e.to, subject: e.subject.slice(0, 200), status: e.status, ref: e.ref || null }));
}
/** Something went wrong. The same problem is one line with a count, and opens again if it comes back after being marked fixed. Keep `detail` free of personal data. */
export function noteError(key: string, title: string, detail: string) {
  later(() => createAdminClient().rpc("note_error", { p_key: key.slice(0, 120), p_side: "interviews", p_title: title.slice(0, 200), p_detail: detail.slice(0, 600) }));
}

type Job = (request: Request) => Promise<Response>;
/** Wraps a daily job so that the admin can see when it ran, how long it took and what it said. */
export function job(name: string, run: Job): Job {
  return async (request) => {
    const t = Date.now(), by = request.headers.get("x-proveo-run-by");
    const keep = async (ok: boolean, note: string) => { try { await createAdminClient().from("job_runs").insert({ side: "interviews", job: name, ms: Date.now() - t, ok, note: note.slice(0, 300), by_email: by }); } catch { /* the job itself matters more */ } };
    try {
      const res = await run(request);
      if (res.status === 401) return res;
      const said = (await res.clone().json().catch(() => ({}))) as Record<string, unknown>;
      await keep(res.ok, sayJob(name, said));
      return res;
    } catch (e) {
      await keep(false, (e as Error).message);
      noteError(`job:${name}`, `A daily job failed: ${name}`, (e as Error).message);
      throw e;
    }
  };
}
function sayJob(name: string, r: Record<string, unknown>): string {
  const n = (k: string) => Number(r[k] || 0), s = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;
  if (r.skipped) return "Skipped: not the live site";
  if (name === "reminders") { const x = (r.nudges || {}) as { sent?: number; skipped?: string }; return `${s(n("sent"), "invite reminder")}, ${s(x.sent || 0, "report reminder")} sent${x.skipped ? ` (${x.skipped.replace(/_/g, " ")})` : ""}`; }
  if (name === "team-digest") return `${s(n("unfinished"), "unfinished interview")}, ${s(n("signups"), "missed sign-up")}`;
  if (name === "billing") return `${s(n("markedDue"), "plan")} marked due, ${n("closed")} closed, ${s(n("billsIssued"), "bill")} sent`;
  if (name === "indexnow") return ((r.report as { sent?: number }[]) || []).some((x) => x.sent) ? "Changed pages sent to search engines" : "No page changed";
  return "Done";
}
