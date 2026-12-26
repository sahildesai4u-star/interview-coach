import "server-only";
import { cache } from "react";
import type { Ctx } from "@/lib/admin";
import type { Overview } from "@/lib/websites-types";
import { all } from "./all";
import { dayStart, lastWeeks, shortDay, weekKey, DAY } from "./ist";
import { rupees } from "./pulse";

// The week by week numbers. The page, the Excel file and the picture all read them from here.
export type Metric = { key: string; label: string; values: number[]; money?: boolean; unit?: string; low?: boolean; hint?: string; href?: string };
export type Weeks = { keys: string[]; labels: string[]; metrics: Metric[] };
export const weekLabel = (k: string) => `${shortDay(dayStart(k) + DAY / 2)} to ${shortDay(dayStart(k) + 6.5 * DAY)}`;

export const interviewWeeks = cache(async (admin: Ctx["admin"], n = 8): Promise<Weeks> => {
  const keys = lastWeeks(n), from = new Date(dayStart(keys[0])).toISOString(), at = new Map(keys.map((k, i) => [k, i]));
  type T = { created_at: string };
  const [views, tries, people, members, ivs, done, pays, refunds, tickets, ai] = await Promise.all([
    all<T>(() => admin.from("page_views").select("created_at").eq("landing", true).gte("created_at", from).order("id")),
    all<T & { role: string }>(() => admin.from("guest_tries").select("created_at, role").gte("created_at", from).order("id")),
    all<T & { id: string }>(() => admin.from("profiles").select("id, created_at").eq("is_admin", false).gte("created_at", from).order("id")),
    all<{ user_id: string }>(() => admin.from("org_members").select("user_id").order("id")),
    all<T>(() => admin.from("interviews").select("created_at").is("org_id", null).gte("created_at", from).order("id")),
    all<{ completed_at: string }>(() => admin.from("interviews").select("completed_at").is("org_id", null).eq("status", "completed").gte("completed_at", from).order("id")),
    all<T & { user_id: string; amount_inr: number }>(() => admin.from("payments").select("created_at, user_id, amount_inr").in("status", ["paid", "refunded"]).gte("created_at", from).order("id")),
    all<T & { amount_inr: number }>(() => admin.from("refunds").select("created_at, amount_inr").eq("status", "sent").gte("created_at", from).order("id")).catch(() => []),
    all<T>(() => admin.from("support_tickets").select("created_at").gte("created_at", from).order("id")),
    all<T & { micro: number }>(() => admin.from("ai_usage").select("created_at, micro").gte("created_at", from).order("id"), 200_000).catch(() => []),
  ]);
  const count = <X,>(rows: X[], when: (x: X) => string, much: (x: X) => number = () => 1) => { const out = keys.map(() => 0); for (const r of rows) { const i = at.get(weekKey(when(r))); if (i !== undefined) out[i] += much(r); } return out; };
  const made = (x: T) => x.created_at, staff = new Set(members.map((m) => m.user_id)), started = count(ivs, made), finished = count(done, (x) => x.completed_at);
  const payers = keys.map(() => new Set<string>()); for (const p of pays) { const i = at.get(weekKey(p.created_at)); if (i !== undefined) payers[i].add(p.user_id); }
  return { keys, labels: keys.map(weekLabel), metrics: [
    { key: "income", label: "Money in", values: count(pays, made, (p) => p.amount_inr), money: true, href: "/admin/payments", hint: "From candidates, before Razorpay's fee" },
    { key: "payers", label: "People who paid", values: payers.map((s) => s.size) },
    { key: "refunds", label: "Refunded", values: count(refunds, made, (p) => p.amount_inr), money: true, low: true },
    { key: "visits", label: "Visits", values: count(views, made), href: "/admin/traffic" },
    { key: "signups", label: "New people", values: count(people.filter((p) => !staff.has(p.id)), made), href: "/admin/customers" },
    { key: "tries", label: "Free tries without an account", values: count(tries.filter((t) => !t.role.startsWith("call:")), made) },
    { key: "calls", label: "Gussa Test calls", values: count(tries.filter((t) => t.role.startsWith("call:")), made) },
    { key: "started", label: "Interviews started", values: started, href: "/admin/interviews" },
    { key: "finished", label: "Interviews finished", values: finished },
    { key: "tickets", label: "New tickets", values: count(tickets, made), low: true, href: "/admin/tickets" },
    { key: "ai", label: "AI cost", values: count(ai, made, (x) => Number(x.micro)).map((m) => Math.round(rupees(m))), money: true, low: true, href: "/admin/ai" },
  ] };
});

export function websiteWeeks(o: Overview, n = 8): Weeks {
  const keys = lastWeeks(n, o.now), at = new Map(keys.map((k, i) => [k, i]));
  const count = (list: { at: number | null | undefined; much?: number }[]) => { const out = keys.map(() => 0); for (const x of list) { const i = x.at ? at.get(weekKey(x.at)) : undefined; if (i !== undefined) out[i] += x.much ?? 1; } return out; };
  // Sites with Autopay taking money: how many had paid by the end of each week.
  const paying = keys.map((k) => { const end = dayStart(k) + 7 * DAY; return o.sites.filter((s) => s.charges.some((c) => c.at < end && c.at > end - 38 * DAY)).length; });
  return { keys, labels: keys.map(weekLabel), metrics: [
    { key: "income", label: "Money in", values: count(o.sites.flatMap((s) => s.charges.map((c) => ({ at: c.at, much: c.inr })))), money: true, href: "/admin/websites/money", hint: "Autopay payments that went through" },
    { key: "paying", label: "Sites paying", values: paying },
    { key: "applied", label: "New applications", values: count(o.sites.map((s) => ({ at: s.createdAt }))), href: "/admin/websites/sites" },
    { key: "sent", label: "Sent for approval", values: count(o.sites.map((s) => ({ at: s.submittedAt }))), href: "/admin/websites/approvals" },
    { key: "approved", label: "Approved", values: count(o.sites.map((s) => ({ at: s.approvedAt }))) },
    { key: "opened", label: "Turned on by their owner", values: count(o.sites.map((s) => ({ at: s.openedAt }))) },
    { key: "interest", label: "New on the interest list", values: count(o.interest.map((x) => ({ at: x.at }))), href: "/admin/websites/interest" },
    { key: "ai", label: "AI cost", values: count(o.ai.days.map((d) => ({ at: dayStart(d.day) + DAY / 2, much: d.micro }))).map((m) => Math.round(rupees(m))), money: true, low: true, href: "/admin/ai" },
  ] };
}
