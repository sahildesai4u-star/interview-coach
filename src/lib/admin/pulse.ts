import "server-only";
import { cache } from "react";
import type { Ctx } from "@/lib/admin";
import { maintenanceNow, siteSettings } from "@/lib/site-settings";
import { overview } from "@/lib/websites";
import type { Overview } from "@/lib/websites-types";
import { all, sum } from "./all";
import { ago, DAY, dayStart, dayKey, HOUR, inr, within } from "./ist";
import { stuckPayments } from "./refund";
import { rupees, USD_INR } from "@/lib/budget";

// What needs a person right now, on both sides. The counts in the menu, the alerts bell and the list that opens each
// day are all made here, so they can never disagree.
export type Alert = { id: string; title: string; text: string; href: string; go: string; n: number | string; tone: "bad" | "wait" | "good"; at: string; side: "interviews" | "websites" | "both" };
export type Pulse = { badges: Record<string, number>; alerts: Alert[]; web: "ok" | string; seenAt: string };

/** What the AI has cost since the first of the month, in India time. */
export const aiMonth = cache(async (ctxAdmin: Ctx["admin"]) => {
  const from = new Date(dayStart(`${dayKey(Date.now()).slice(0, 7)}-01`)).toISOString();
  return sum(await all<{ micro: number }>(() => ctxAdmin.from("ai_usage").select("micro").gte("created_at", from).order("id"), 200_000), (x) => Number(x.micro));
});
export { rupees, USD_INR };

export const pulse = cache(async (ctx: Ctx): Promise<Pulse> => {
  const { admin, state } = ctx, now = Date.now(), head = { count: "exact" as const, head: true }, badges: Record<string, number> = {}, alerts: Alert[] = [];
  const [tickets, enquiries, requests, errors, privacy, stuck, lastRuns, settings, spent, web, trials, dueOrgs, mails, studioMails] = await Promise.all([
    admin.from("support_tickets").select("id, subject, email, updated_at, unread_by_admin, status").neq("status", "resolved").order("updated_at", { ascending: true }).limit(200),
    admin.from("studio_enquiries").select("id, name, created_at", { count: "exact" }).eq("status", "new").order("created_at", { ascending: true }).limit(1),
    admin.from("employer_requests").select("id, company, created_at", { count: "exact" }).eq("status", "new").order("created_at", { ascending: true }).limit(1),
    admin.from("app_errors").select("id, title, detail, count, last_at", { count: "exact" }).eq("status", "open").order("last_at", { ascending: false }).limit(3),
    admin.from("privacy_requests").select("id, kind, email, due_at", { count: "exact" }).eq("status", "open").order("due_at", { ascending: true }).limit(1),
    stuckPayments(admin),
    admin.from("job_runs").select("job, ok, note, created_at").gte("created_at", new Date(now - 2 * DAY).toISOString()).order("created_at", { ascending: false }).limit(40),
    siteSettings(), aiMonth(admin).catch(() => 0), overview(),
    admin.from("organizations").select("id, name, period_end").eq("plan", "trial").eq("status", "active").gt("period_end", new Date(now).toISOString()).lt("period_end", new Date(now + 3 * DAY).toISOString()).limit(5),
    admin.from("organizations").select("id", head).eq("payment_status", "due").eq("status", "active"),
    ...(["interviews", "websites"] as const).map((side) => admin.from("email_log").select("id, created_at", { count: "exact" }).eq("side", side).eq("status", "failed").gte("created_at", new Date(now - DAY).toISOString()).order("created_at", { ascending: false }).limit(1)),
  ]);
  const add = (a: Omit<Alert, "side"> & { side?: Alert["side"] }) => alerts.push({ side: "interviews", ...a });
  const unread = (tickets.data || []).filter((t) => t.unread_by_admin), oldest = unread[0];
  badges.tickets = unread.length; badges.enquiries = enquiries.count || 0; badges.requests = requests.count || 0; badges.errors = errors.count || 0; badges.privacy = privacy.count || 0; badges.stuck = stuck.length;
  if (stuck.length) add({ id: `stuck:${stuck[0].payment}`, n: stuck.length, title: `${stuck.length} payment${stuck.length > 1 ? "s" : ""} taken but not delivered`, text: `The oldest came in ${ago(stuck.at(-1)!.at, now)}.`, href: "/admin/payments?show=stuck", go: "Deliver", tone: "bad", at: stuck[0].at });
  if (oldest) { const late = now - Date.parse(oldest.updated_at) > DAY; add({ id: `tickets:${unread.at(-1)!.id}:${unread.at(-1)!.updated_at}`, n: unread.length, title: `${unread.length} ticket${unread.length > 1 ? "s" : ""} waiting for an answer`, text: `Longest wait: “${oldest.subject}”, ${ago(oldest.updated_at, now)}.`, href: "/admin/tickets", go: "Answer", tone: late ? "bad" : "wait", at: unread.at(-1)!.updated_at }); }
  if (requests.count) add({ id: `requests:${requests.data![0].id}`, n: requests.count, title: `${requests.count} employer${requests.count > 1 ? "s" : ""} asked for access`, text: `${requests.data![0].company}, ${ago(requests.data![0].created_at, now)}.`, href: "/admin/employers/requests", go: "Look", tone: "wait", at: requests.data![0].created_at });
  if (enquiries.count) add({ side: "websites", id: `enquiries:${enquiries.data![0].id}`, n: enquiries.count, title: `${enquiries.count} new Studio enquir${enquiries.count > 1 ? "ies" : "y"}`, text: `${enquiries.data![0].name}, ${ago(enquiries.data![0].created_at, now)}.`, href: "/admin/websites/enquiries", go: "Look", tone: "wait", at: enquiries.data![0].created_at });
  if (errors.count) { const e = errors.data![0]; add({ side: "both", id: `errors:${e.id}:${e.last_at}`, n: errors.count, title: `${errors.count} open problem${errors.count > 1 ? "s" : ""}`, text: `Newest: ${e.title}, ${ago(e.last_at, now)}.`, href: "/admin/health", go: "See", tone: now - Date.parse(e.last_at) < DAY ? "bad" : "wait", at: e.last_at }); }
  if (privacy.count) { const p = privacy.data![0], close = Date.parse(p.due_at) - now < 2 * DAY; add({ side: "both", id: `privacy:${p.id}`, n: privacy.count, title: `${privacy.count} privacy request${privacy.count > 1 ? "s" : ""} open`, text: `The first is due ${within(p.due_at, now)}.`, href: "/admin/privacy", go: "Open", tone: close ? "bad" : "wait", at: new Date(Date.parse(p.due_at) - 7 * DAY).toISOString() }); }
  const seen = new Set<string>();
  for (const r of lastRuns.data || []) { if (seen.has(r.job)) continue; seen.add(r.job); if (!r.ok) add({ side: "both", id: `job:${r.job}:${r.created_at}`, n: 1, title: `A daily job failed: ${r.job}`, text: r.note || "It gave no reason.", href: "/admin/jobs", go: "Run again", tone: "bad", at: r.created_at }); }
  const b = settings.ai_budget, used = rupees(spent);
  if (b.monthInr && used >= (b.monthInr * b.warnPct) / 100) add({ side: "both", id: `ai:${dayKey(now).slice(0, 7)}:${used >= b.monthInr ? "over" : "near"}`, n: `${Math.round((used / b.monthInr) * 100)}%`, title: used >= b.monthInr ? "The AI budget for this month is used up" : "The AI budget is nearly used up", text: `${inr(used)} of ${inr(b.monthInr)} so far.`, href: "/admin/ai", go: "See", tone: used >= b.monthInr ? "bad" : "wait", at: new Date(now - HOUR).toISOString() });
  for (const o of trials.data || []) add({ id: `trial:${o.id}`, n: 1, title: `${o.name}'s trial ends ${within(o.period_end, now)}`, text: "A short call now often decides it.", href: `/admin/employers/orgs/${o.id}`, go: "Open", tone: "wait", at: new Date(Date.parse(o.period_end) - 3 * DAY).toISOString() });
  if (dueOrgs.count) add({ id: `orgdue:${dueOrgs.count}:${dayKey(now)}`, n: dueOrgs.count, title: `${dueOrgs.count} employer${dueOrgs.count > 1 ? "s have" : " has"} a payment due`, text: "They stay open for 3 days after the due date.", href: "/admin/employers/orgs?show=due", go: "See", tone: "wait", at: new Date(dayStart(dayKey(now))).toISOString() });
  if (mails.count) add({ id: `mails:${mails.data![0].id}`, n: mails.count, title: `${mails.count} email${mails.count > 1 ? "s" : ""} didn't go out today`, text: "The list says who they were for.", href: "/admin/emails?show=failed", go: "See", tone: "wait", at: mails.data![0].created_at });
  if (studioMails.count) add({ side: "websites", id: `studiomail:${studioMails.data![0].id}`, n: studioMails.count, title: `${studioMails.count} Studio email${studioMails.count > 1 ? "s" : ""} didn't go out today`, text: "The enquiry itself is kept, under Studio enquiries.", href: "/admin/websites/messages?show=failed", go: "See", tone: "wait", at: studioMails.data![0].created_at });
  if (maintenanceNow(settings.maintenance, now) === "on") add({ id: `pause:${settings.maintenance.from}`, n: "!", title: "The interview site is paused for visitors", text: settings.maintenance.till ? `It opens ${within(settings.maintenance.till, now)}.` : "It has no end time.", href: "/admin/notices", go: "Open it", tone: "bad", at: settings.maintenance.from! });

  const w = "error" in web ? null : (web as Overview);
  if (w) {
    const wait = w.sites.filter((s) => s.state === "review" || s.update).sort((a, z) => (a.dueAt || 0) - (z.dueAt || 0)), late = wait.filter((s) => s.dueAt && s.dueAt < w.now), fresh = w.interest.filter((x) => x.status === "new"), failed = w.sites.filter((s) => s.state === "grace"), ending = w.sites.filter((s) => s.state === "trial" && s.autopay !== "on" && s.trialEndsAt && s.trialEndsAt - s.now < 3 * DAY), asked = w.sites.filter((s) => s.asked), add1 = w.sites.filter((s) => s.domain?.state === "ours"), down = w.sites.filter((s) => s.domain?.state === "down"), bad = w.mails.filter((m) => m.went === "failed" && w.now - m.at < DAY);
    badges.approvals = wait.length; badges.interest = fresh.length;
    if (wait.length) add({ side: "websites", id: `approve:${wait.map((s) => s.id.slice(-6)).join("")}`, n: late.length || wait.length, title: late.length ? `${late.length} approval${late.length > 1 ? "s are" : " is"} past the promised day` : `${wait.length} site${wait.length > 1 ? "s" : ""} waiting for your approval`, text: late.length ? `${wait[0].name} was due ${ago(wait[0].dueAt!, wait[0].now)}.` : `${wait[0].name}, due ${within(wait[0].dueAt || w.now, wait[0].now)}.`, href: wait.length === 1 ? `/admin/websites/${wait[0].id}` : "/admin/websites/approvals", go: "Check", tone: late.length ? "bad" : "wait", at: new Date(Math.max(...wait.map((s) => s.submittedAt || 0))).toISOString() });
    if (failed.length) add({ side: "websites", id: `grace:${failed.map((s) => s.id.slice(-6)).join("")}`, n: failed.length, title: `${failed.length} site${failed.length > 1 ? "s have" : " has"} a failed payment`, text: `${failed[0].name}. Their site stays up for a few days while the bank tries again.`, href: "/admin/websites/money?show=grace", go: "See", tone: "bad", at: new Date(w.now - HOUR).toISOString() });
    if (add1.length) add({ side: "websites", id: `domain:${add1.map((s) => `${s.id.slice(-6)}${s.domain!.since}`).join("")}`, n: add1.length, title: `${add1.length} domain${add1.length > 1 ? "s" : ""} to add in Netlify`, text: `${add1[0].domain!.name}, for ${add1[0].name}. Their settings are right.`, href: add1.length === 1 ? `/admin/websites/${add1[0].id}#domain` : "/admin/websites/sites?show=domain", go: "See how", tone: "wait", at: new Date(Math.max(...add1.map((s) => s.domain!.since))).toISOString() });
    if (down.length) add({ side: "websites", id: `domaindown:${down.map((s) => `${s.id.slice(-6)}${s.domain!.since}`).join("")}`, n: down.length, title: `${down.length} customer domain${down.length > 1 ? "s don't" : " doesn't"} open`, text: `${down[0].domain!.name}, for ${down[0].name}. The site is still open at ${down[0].address}.`, href: down.length === 1 ? `/admin/websites/${down[0].id}#domain` : "/admin/websites/sites?show=domain", go: "See", tone: "bad", at: new Date(Math.max(...down.map((s) => s.domain!.since))).toISOString() });
    if (asked.length) add({ side: "websites", id: `asked:${asked.map((s) => `${s.id.slice(-6)}${s.asked!.at}`).join("")}`, n: asked.length, title: `${asked.length} business${asked.length > 1 ? "es" : ""} wrote to you`, text: `${asked[0].name}: “${asked[0].asked!.text.slice(0, 90)}”`, href: `/admin/websites/${asked[0].id}#talk`, go: "Answer", tone: "wait", at: new Date(Math.max(...asked.map((s) => s.asked!.at))).toISOString() });
    if (ending.length) add({ side: "websites", id: `ending:${ending.map((s) => s.id.slice(-6)).join("")}`, n: ending.length, title: `${ending.length} site${ending.length > 1 ? "s" : ""} will pause soon, no Autopay yet`, text: `${ending[0].name}: free days end ${within(ending[0].trialEndsAt!, ending[0].now)}.`, href: "/admin/websites/money?show=trial", go: "See", tone: "wait", at: new Date(w.now - 2 * HOUR).toISOString() });
    if (fresh.length) add({ side: "websites", id: `interest:${fresh[0].id}`, n: fresh.length, title: `${fresh.length} new on the interest list`, text: `${fresh[0].business || fresh[0].name}, ${ago(fresh[0].at, w.now)}.`, href: "/admin/websites/interest", go: "Look", tone: "wait", at: new Date(fresh[0].at).toISOString() });
    if (bad.length) add({ side: "websites", id: `webmail:${bad[0].at}`, n: bad.length, title: `${bad.length} website email${bad.length > 1 ? "s" : ""} didn't go out`, text: `For ${bad[0].name}.`, href: "/admin/websites/messages", go: "See", tone: "bad", at: new Date(bad[0].at).toISOString() });
  }
  const hidden = new Set(state.alerts_done || []), rank = { bad: 0, wait: 1, good: 2 };
  return { badges, alerts: alerts.filter((a) => !hidden.has(a.id)).sort((a, z) => rank[a.tone] - rank[z.tone] || Date.parse(z.at) - Date.parse(a.at)), web: w ? "ok" : (web as { error: string }).error, seenAt: state.alerts_seen_at || new Date(0).toISOString() };
});
