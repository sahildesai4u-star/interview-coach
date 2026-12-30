import "server-only";
import { revalidateTag } from "next/cache";
import { logAdminAction, type Ctx } from "@/lib/admin";
import { FEATURE_SWITCHES, ORG_PLANS, PRICE_LIST, type OrgPlan, type PriceKey, type SwitchId } from "@/lib/config";
import { runMark } from "@/lib/cron";
import { finishInterview } from "@/lib/finish-interview";
import { siteOrigin } from "@/lib/invite-mail";
import { addMemberByEmail, planAllowance, slugify, TRIAL_DAYS } from "@/lib/orgs";
import { resetPractice } from "@/lib/practice/engine";
import { PRACTICE } from "@/lib/practice/flag";
import { removeAccount } from "@/lib/remove-account";
import { adminState, saveState, turnOff } from "@/lib/second";
import { saveSetting, siteSettings, NO_MAINTENANCE, type SavedReply } from "@/lib/site-settings";
import { SITE } from "@/lib/site";
import { notifyCustomer } from "@/lib/ticket-mail";
import { DOMAIN_FOUND } from "@/lib/domain-words";
import { web } from "@/lib/websites";
import { WORDING, type WordingKey } from "@/lib/wording";
import { fullDay, inr } from "./ist";
import { changeOrg, type Body as OrgBody } from "./org-change";
import { Refuse } from "./refuse";
import { askRazorpay, deliverAgain, PURPOSE, refund } from "./refund";

// Everything the admin can change, by name. The page only sends the name and what was typed: who may do it, whether it
// makes sense now, and the line in the change log are all decided here.
type In = Record<string, unknown>;
type Out = { say?: string; go?: string } & Record<string, unknown>;
type Do = { super?: boolean; run: (c: Ctx, i: In, req: Request) => Promise<Out | void> };

const str = (v: unknown, n = 300) => String(v ?? "").replace(/\r/g, "").trim().slice(0, n);
const need = (v: unknown, words: string, n = 300, least = 1) => { const s = str(v, n); if (s.length < least) throw new Refuse(words); return s; };
const int = (v: unknown, a: number, b: number, words: string) => { const n = Number(v); if (v === "" || v === null || !Number.isInteger(n) || n < a || n > b) throw new Refuse(words); return n; };
const uuid = (v: unknown) => { const s = str(v, 40); if (!/^[0-9a-f-]{36}$/.test(s)) throw new Refuse("This wasn't found. Please reload the page."); return s; };
const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/;
/** What a date or time box sends, read as India time. A day alone means the end of that day. */
const when = (v: unknown) => { const s = str(v, 40); if (!s) return null; const t = Date.parse(/^\d{4}-\d\d-\d\d$/.test(s) ? `${s}T23:59:00+05:30` : /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s) ? `${s}:00+05:30` : s); if (Number.isNaN(t)) throw new Refuse("This date can't be read."); return new Date(t).toISOString(); };
const ok = (r: { error: { message: string } | null }) => { if (r.error) { console.error("Admin change", r.error.message); throw new Refuse("This couldn't be saved. Please try again."); } };
const log = (c: Ctx, action: string, details?: In, who?: { id?: string | null; email?: string | null } | null) => logAdminAction(c.admin, { adminId: c.user.id, action, targetUser: who?.id, targetEmail: who?.email, details });
async function person(c: Ctx, id: unknown) {
  const { data } = await c.admin.from("profiles").select("*").eq("id", uuid(id)).maybeSingle();
  if (!data) throw new Refuse("This account wasn't found.");
  return data as { id: string; email: string | null; full_name: string | null; is_admin: boolean; admin_level: string | null; identity_name: string | null; pass_until: string | null; pass_reports: number };
}
async function site<T extends object>(body: { act: string } & In) { const r = await web<T>(body); if (r && "error" in r) throw new Refuse(String(r.error)); return r as T; }
const named = async (body: { act: string } & In) => site<{ name: string }>(body);

const TICKET = ["open", "in_progress", "resolved"], ENQUIRY = ["new", "contacted", "won", "closed"], STAGES = ["new", "contacted", "in_discussion", "not_going_ahead"];
const JOBS: Record<string, () => Promise<{ GET: (r: Request) => Promise<Response> }>> = {
  reminders: () => import("@/app/api/cron/reminders/route"), billing: () => import("@/app/api/cron/billing/route"), "team-digest": () => import("@/app/api/cron/team-digest/route"), indexnow: () => import("@/app/api/cron/indexnow/route"),
};

export const ACTS: Record<string, Do> = {
  "practice.level": { run: async (c, i) => { if (!PRACTICE) throw new Refuse("This is the real site."); const to = i.level === "support" ? "support" : "super"; ok(await c.admin.from("profiles").update({ admin_level: to }).eq("id", c.user.id)); return { say: to === "support" ? "You now see what a helper sees" : "You have full access again" }; } },
  "practice.reset": { run: async () => { if (!PRACTICE) throw new Refuse("This is the real site."); await resetPractice(); for (const t of ["site-settings", "prices", "switches"]) revalidateTag(t); await web({ act: "samples" }); return { say: "The practice copy is back at the start" }; } },

  // ---------- alerts
  "alerts.seen": { run: async (c) => { await saveState(c.user.id, { alerts_seen_at: new Date().toISOString() }); } },
  "alerts.done": { run: async (c, i) => { const st = await adminState(c.user.id); await saveState(c.user.id, { alerts_done: [...new Set([need(i.id, "Which alert?", 160), ...(st.alerts_done || [])])].slice(0, 200) }); return { say: "Hidden until something new happens" }; } },

  // ---------- people
  "person.credits": { run: async (c, i) => { const p = await person(c, i.id), mode = i.mode === "audio" ? "audio" : "video", count = int(i.count, 1, 10, "Choose from 1 to 10."); ok(await c.admin.rpc("add_credits", { p_user: p.id, p_mode: mode, p_n: count })); await log(c, "grant", { mode, count, note: str(i.note) || null }, p); return { say: `Gave ${count} free ${mode} interview${count > 1 ? "s" : ""}` }; } },
  "person.pass": { run: async (c, i) => { const p = await person(c, i.id), days = int(i.days, 1, 60, "Choose from 1 to 60 days."), reports = int(i.reports, 1, 30, "Choose from 1 to 30 reports."); ok(await c.admin.rpc("add_pass", { p_user: p.id, p_days: days, p_reports: reports })); await log(c, "pass_given", { days, reports, note: str(i.note) || null }, p); return { say: "Week Pass given" }; } },
  "person.block": { run: async (c, i) => { const p = await person(c, i.id), on = i.on === true; if (p.is_admin) throw new Refuse("This is an admin account. Use the Team page."); const why = on ? need(i.note, "Write why, for the log.", 300, 4) : ""; ok(await c.admin.from("profiles").update({ blocked: on }).eq("id", p.id)); await log(c, on ? "block" : "unblock", { note: why || null }, p); return { say: on ? "Blocked. They can't start interviews" : "Unblocked" }; } },
  "person.name": { run: async (c, i) => { const p = await person(c, i.id); ok(await c.admin.from("profiles").update({ identity_name: null }).eq("id", p.id)); await log(c, "reset_identity", { previous: p.identity_name }, p); return { say: "Name lock cleared. Their next CV sets it again" }; } },
  "person.cv": { run: async (c, i) => { const p = await person(c, i.id); ok(await c.admin.from("profiles").update({ cv_uploads_30d: 0, cv_window_start: null }).eq("id", p.id)); await log(c, "reset_cv_limit", {}, p); return { say: "They can upload a CV again" }; } },
  "person.write": { run: async (c, i) => {
    const p = await person(c, i.id), subject = need(i.subject, "Write a subject.", 140, 3), body = need(i.body, "Write your message.", 4000, 3);
    if (!p.email) throw new Refuse("This account has no email address.");
    const { data: t, error } = await c.admin.from("support_tickets").insert({ user_id: p.id, email: p.email, subject, category: "other", status: "in_progress", unread_by_user: true, unread_by_admin: false, contact_name: p.full_name }).select("id, email_token, subject, email, contact_name").single();
    if (error || !t) throw new Refuse("This couldn't be sent. Please try again.");
    ok(await c.admin.from("ticket_messages").insert({ ticket_id: t.id, author_id: c.user.id, is_admin: true, body }));
    const mail = await notifyCustomer(t, body, { hasAccount: true }); await log(c, "ticket_new", { ticket: t.id }, p);
    return { say: mail === "sent" ? "Sent. Their answer comes back as this ticket" : "Kept as a ticket, but the email didn't go out", go: `/admin/tickets/${t.id}` };
  } },
  // Seeing someone's page needs a reason, and the reason is kept.
  "person.see": { run: async (c, i) => { const p = await person(c, i.id); await log(c, "seen_as", { why: need(i.why, "Write why you need to look.", 200, 4) }, p); return { go: `/admin/customers/${p.id}/see` }; } },
  "person.delete": { super: true, run: async (c, i) => {
    const p = await person(c, i.id); if (p.is_admin) throw new Refuse("Take away the admin access first, on the Team page.");
    const { data: owner } = await c.admin.from("org_members").select("org_id").eq("user_id", p.id).eq("role", "owner").limit(1);
    if (owner?.length) throw new Refuse("This person owns an employer workspace. Hand it over or close it first.");
    const no = await removeAccount(c.admin, p.id, (p.email || "").toLowerCase()); if (no) throw new Refuse(no);
    await log(c, "person_deleted", { why: str(i.note) || null }); return { say: "The account and its data are deleted", go: "/admin/customers" };
  } },

  // ---------- notes
  "note.add": { run: async (c, i) => { const about = need(i.about, "Note about what?", 80), body = need(i.body, "Write the note.", 2000, 2); if (!/^(person|ticket|enquiry|site|org):[\w-]{6,40}$/.test(about)) throw new Refuse("Note about what?"); ok(await c.admin.from("admin_notes").insert({ about, body, by_email: c.user.email || null })); return { say: "Note kept. Only the team sees it" }; } },
  "note.remove": { run: async (c, i) => { ok(await c.admin.from("admin_notes").delete().eq("id", uuid(i.id))); await log(c, "note_remove"); return { say: "Note removed" }; } },

  // ---------- interviews
  "interview.free": { run: async (c, i) => { const { data: iv } = await c.admin.from("interviews").select("id, user_id, paid").eq("id", uuid(i.id)).maybeSingle(); if (!iv) throw new Refuse("This interview wasn't found."); const p = await person(c, iv.user_id); ok(await c.admin.from("interviews").update({ paid: true }).eq("id", iv.id)); await log(c, "unlock_interview", { interview: iv.id }, p); return { say: "The full report is open for them" }; } },
  "interview.report": { run: async (c, i) => {
    const { data: iv } = await c.admin.from("interviews").select("*").eq("id", uuid(i.id)).maybeSingle();
    if (!iv || iv.status === "completed") throw new Refuse("This interview already has its report.");
    const p = await person(c, iv.user_id);
    if (PRACTICE) ok(await c.admin.from("interviews").update({ status: "completed", completed_at: new Date().toISOString(), overall_score: 64 }).eq("id", iv.id));
    else { const r = await finishInterview(c.admin, iv, p.email); if (r.error) throw new Refuse(r.error.replace("Answer at least one question before finishing.", "Nothing was answered, so there is nothing to score.")); }
    await log(c, "report_made", { interview: iv.id }, p); return { say: "The report is ready. They see it when they open the interview" };
  } },

  // ---------- money
  "payment.refund": { super: true, run: async (c, i) => { const p = await refund(c, uuid(i.id), need(i.reason, "Write why, for the log.", 200, 4), i.back === true); return { say: `${inr(p.amount_inr)} is on its way back` }; } },
  "payment.deliver": { run: async (c, i) => { const p = await deliverAgain(c, uuid(i.id)); return { say: `Delivered: ${PURPOSE[p.purpose] || "the purchase"}` }; } },
  "payment.ask": { run: async (c, i) => ({ say: await askRazorpay(c, uuid(i.id)) }) },

  // ---------- tickets and enquiries
  "ticket.reply": { run: async (c, i) => {
    const id = uuid(i.id), text = str(i.body, 4000), status = TICKET.includes(String(i.status)) ? String(i.status) : ""; if (!text && !status) throw new Refuse("Write your answer first.");
    const { data: t } = await c.admin.from("support_tickets").select("id, user_id, email, email_token, subject, contact_name, status").eq("id", id).maybeSingle(); if (!t) throw new Refuse("This ticket wasn't found.");
    if (text) ok(await c.admin.from("ticket_messages").insert({ ticket_id: id, author_id: c.user.id, is_admin: true, body: text }));
    ok(await c.admin.from("support_tickets").update({ updated_at: new Date().toISOString(), unread_by_admin: false, status: status || "in_progress", ...(text ? { unread_by_user: true } : {}) }).eq("id", id));
    const mail = text ? await notifyCustomer(t, text, { hasAccount: Boolean(t.user_id) }) : null;
    await log(c, text ? "ticket_reply" : "ticket_status", { ticket: id, status: status || "in_progress" }, { id: t.user_id, email: t.email });
    return { say: !text ? "Saved" : mail === "sent" ? "Answer sent by email" : "Kept, but the email didn't go out" };
  } },
  "replies.save": { run: async (c, i) => { const list = (await siteSettings()).saved_replies, id = str(i.id, 20), title = need(i.title, "Give it a short name.", 60, 2), body = need(i.body, "Write the answer.", 2000, 3), one: SavedReply = { id: id || Math.random().toString(36).slice(2, 10), title, body }; await saveSetting("saved_replies", (id ? list.map((x) => (x.id === id ? one : x)) : [...list, one]).slice(0, 40)); await log(c, "replies_saved", { note: title }); return { say: "Saved answer kept" }; } },
  "replies.remove": { run: async (c, i) => { const list = (await siteSettings()).saved_replies; await saveSetting("saved_replies", list.filter((x) => x.id !== str(i.id, 20))); await log(c, "replies_saved"); return { say: "Saved answer removed" }; } },
  "enquiry.move": { run: async (c, i) => { const status = String(i.status); if (!ENQUIRY.includes(status)) throw new Refuse("Unknown step."); const { data } = await c.admin.from("studio_enquiries").update({ status }).eq("id", uuid(i.id)).select("email"); await log(c, "enquiry", { status }, { email: data?.[0]?.email }); return { say: `Moved to ${status}` }; } },

  // ---------- employers
  "org.change": { run: async (c, i) => { await changeOrg(c, uuid(i.id), (i.change || i) as OrgBody); return { say: str(i.done, 80) || "Saved" }; } },
  "org.plan": { run: async (c, i) => { const now = i.when !== "date"; await changeOrg(c, uuid(i.id), { planChange: { plan: str(i.plan, 20), effective: now ? "now" : need(i.date, "Pick the day.", 10, 10) } }); return { say: now ? "Plan changed" : "The change is planned" }; } },
  "org.past": { super: true, run: async (c, i) => { const until = need(i.until, "Pick the day.", 10, 10); await changeOrg(c, uuid(i.id), { override: { until: new Date(`${until}T23:59:59+05:30`).toISOString(), reason: need(i.reason, "Write why, for the log.", 300, 3) } }); return { say: `Open until ${fullDay(`${until}T12:00:00+05:30`)}` }; } },
  "org.numbers": { super: true, run: async (c, i) => { const id = uuid(i.id); if (i.interviews !== undefined) await changeOrg(c, id, { included_interviews: int(i.interviews, 0, 1_000_000, "Write a whole number."), included_screens: int(i.screens, 0, 1_000_000, "Write a whole number.") }); if (i.price !== undefined) await changeOrg(c, id, { priceOverride: i.price === null || i.price === "" ? null : int(i.price, 0, 10_000_000, "Write the price in rupees.") }); if (i.seats !== undefined) await changeOrg(c, id, { seatsOverride: i.seats === null || i.seats === "" ? null : int(i.seats, 1, 500, "Choose from 1 to 500 logins.") }); return { say: "Saved" }; } },
  "org.member.add": { run: async (c, i, req) => {
    const id = uuid(i.id), email = str(i.email, 200).toLowerCase(); if (!EMAIL.test(email)) throw new Refuse("Write a full email address.");
    const { data: org } = await c.admin.from("organizations").select("id, name").eq("id", id).maybeSingle(); if (!org) throw new Refuse("This workspace wasn't found.");
    const r = await addMemberByEmail(c.admin, { orgId: id, orgName: org.name, email, role: i.role === "owner" ? "owner" : "recruiter", origin: siteOrigin(req), direct: true });
    if (r.status === "admin") throw new Refuse("Admin accounts can't join an employer. Use another email."); if (r.status === "seat_limit") throw new Refuse(`This plan allows ${r.limit} login${r.limit === 1 ? "" : "s"}.`); if (r.status === "failed") throw new Refuse("This couldn't be saved. Please try again.");
    await log(c, "org_member_add", { org_id: id, status: r.status }, { email }); return { say: r.status === "added" ? "Added. They can open the workspace now" : "Invited. They join when they sign in" };
  } },
  "org.member.remove": { run: async (c, i) => { const id = uuid(i.id); if (i.userId) ok(await c.admin.from("org_members").delete().eq("org_id", id).eq("user_id", uuid(i.userId))); else ok(await c.admin.from("org_pending_members").delete().eq("org_id", id).eq("id", uuid(i.pendingId))); await log(c, "org_member_remove", { org_id: id }); return { say: "Removed" }; } },
  "request.move": { run: async (c, i) => { const status = String(i.status); if (!STAGES.includes(status)) throw new Refuse("Use Approve to open a workspace."); ok(await c.admin.from("employer_requests").update({ status, updated_at: new Date().toISOString() }).eq("id", uuid(i.id))); await log(c, "employer_request_update", { status }); return { say: "Moved" }; } },
  "request.note": { run: async (c, i) => { ok(await c.admin.from("employer_requests").update({ admin_notes: str(i.note, 4000), updated_at: new Date().toISOString() }).eq("id", uuid(i.id))); return { say: "Note kept" }; } },
  "request.approve": { super: true, run: async (c, i, req) => {
    const id = uuid(i.id), plan = (String(i.plan) in ORG_PLANS ? String(i.plan) : "trial") as OrgPlan, { data: r } = await c.admin.from("employer_requests").select("*").eq("id", id).maybeSingle();
    if (!r) throw new Refuse("This request wasn't found."); if (r.org_id) throw new Refuse("This one is already approved.");
    const { data: org, error } = await c.admin.from("organizations").insert({ name: r.company, slug: slugify(r.company), status: "active", plan, ...planAllowance(plan), period_end: plan === "trial" ? new Date(Date.now() + TRIAL_DAYS * 86400000).toISOString() : null }).select("id, name").single();
    if (error || !org) throw new Refuse("The workspace couldn't be made. Please try again.");
    const m = await addMemberByEmail(c.admin, { orgId: org.id, orgName: org.name, email: r.email, role: "owner", origin: siteOrigin(req), direct: true });
    await c.admin.from("employer_requests").update({ status: "approved", org_id: org.id, updated_at: new Date().toISOString() }).eq("id", id); await log(c, "employer_approved", { org_id: org.id, plan, member: m.status }, { email: r.email });
    return { say: m.status === "added" ? "Workspace ready. They can sign in now" : "Workspace ready. We emailed them an invitation", go: `/admin/employers/orgs/${org.id}` };
  } },

  // ---------- the site
  "prices.save": { super: true, run: async (c, i) => {
    const had = (await siteSettings()).prices, next: Record<string, number> = {}, what: string[] = [];
    for (const k of Object.keys(PRICE_LIST) as PriceKey[]) { const n = i[k] === null || i[k] === "" ? PRICE_LIST[k].start : int(i[k], 1, 99_999, `${PRICE_LIST[k].label}: write whole rupees, from 1 to 99,999.`); if (n !== PRICE_LIST[k].start) next[k] = n; if (n !== (had[k] ?? PRICE_LIST[k].start)) what.push(`${PRICE_LIST[k].label} ${inr(had[k] ?? PRICE_LIST[k].start)} to ${inr(n)}`); }
    if (!what.length) throw new Refuse("Nothing was changed."); await saveSetting("prices", next); await log(c, "prices", { what: what.join("; ") }); return { say: "New prices are on the site" };
  } },
  "offer.start": { super: true, run: async (c, i) => { const pct = int(i.pct, 5, 90, "Choose from 5 to 90 percent."), day = need(i.till, "Pick the last day.", 10, 10), ends = new Date(`${day}T23:59:00+05:30`); if (!(ends.getTime() > Date.now()) || ends.getTime() > Date.now() + 120 * 86_400_000) throw new Refuse("Pick a last day within the next 4 months."); const value = { pct, ends_at: ends.toISOString() }; ok(await c.admin.from("app_settings").upsert({ key: "launch_offer", value, updated_at: new Date().toISOString() })); revalidateTag("prices"); await log(c, "offer_start", value); return { say: `${pct}% off until ${fullDay(ends)}` }; } },
  "offer.stop": { super: true, run: async (c) => { ok(await c.admin.from("app_settings").upsert({ key: "launch_offer", value: { pct: 50, ends_at: null }, updated_at: new Date().toISOString() })); revalidateTag("prices"); await log(c, "offer_stop"); return { say: "The offer has ended" }; } },
  "switch.set": { super: true, run: async (c, i) => {
    const id = str(i.id, 40) as SwitchId, on = i.on === true; if (!(id in FEATURE_SWITCHES)) throw new Refuse("Unknown switch.");
    const till = on ? null : when(i.till); if (till && Date.parse(till) < Date.now()) throw new Refuse("Pick a time that is still to come.");
    const { data } = await c.admin.from("app_settings").select("value").eq("key", "switches").maybeSingle(); ok(await c.admin.from("app_settings").upsert({ key: "switches", value: { ...((data?.value as In) || {}), [id]: on }, updated_at: new Date().toISOString() }));
    const back = { ...(await siteSettings()).switch_back }; delete back[id]; if (till) back[id] = till; await saveSetting("switch_back", back); revalidateTag("switches");
    await log(c, on ? "switch_on" : "switch_off", { id, till, note: str(i.note) || null }); return { say: `${FEATURE_SWITCHES[id].label} ${on ? "is on" : till ? `is off, and comes back ${fullDay(till)}` : "is off"}` };
  } },
  "notice.save": { super: true, run: async (c, i) => { const text = need(i.text, "Write the notice.", 180, 3), link = str(i.link, 300); if (link && !/^(\/(?!\/)|https:\/\/)/.test(link)) throw new Refuse("A link starts with https:// or with /."); await saveSetting("banner", { on: true, text, link, linkLabel: str(i.linkLabel, 40) || (link ? "Read more" : ""), tone: i.tone === "good" || i.tone === "warn" ? i.tone : "note", who: i.who === "candidates" || i.who === "employers" ? i.who : "all", till: when(i.till) }); await log(c, "notice_on", { note: text }); return { say: "The notice is on the site" }; } },
  "notice.off": { super: true, run: async (c) => { await saveSetting("banner", { ...(await siteSettings()).banner, on: false }); await log(c, "notice_off"); return { say: "The notice is down" }; } },
  "maintenance.save": { super: true, run: async (c, i) => { const from = i.now === "now" ? new Date().toISOString() : when(i.from), till = when(i.till); if (!from) throw new Refuse("Pick when the pause starts."); if (till && Date.parse(till) <= Math.max(Date.now(), Date.parse(from))) throw new Refuse("The end has to come after the start."); await saveSetting("maintenance", { from, till, text: str(i.text, 300) }); await log(c, "maintenance_set", { from, till }); return { say: i.now === "now" ? "The site is paused for visitors" : "The pause is planned" }; } },
  "maintenance.stop": { super: true, run: async (c) => { await saveSetting("maintenance", NO_MAINTENANCE); await log(c, "maintenance_off"); return { say: "The site is open" }; } },
  "wording.save": { super: true, run: async (c, i) => {
    const key = str(i.key, 40) as WordingKey; if (!(key in WORDING)) throw new Refuse("Unknown wording."); const text = need(i.text, "It can't be empty.", 1500, 2), known = WORDING[key].fill as readonly string[];
    const odd = [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((w) => !known.includes(w)); if (odd.length) throw new Refuse(`{${odd[0]}} can't be filled in here. ${known.length ? `Use ${known.map((k) => `{${k}}`).join(" or ")}.` : "This text has no words in brackets."}`);
    await saveSetting("wording", { ...(await siteSettings()).wording, [key]: text }); await log(c, "wording", { key }); return { say: "Saved. The next one uses these words" };
  } },
  "wording.reset": { super: true, run: async (c, i) => { const w = { ...(await siteSettings()).wording }; delete w[str(i.key, 40)]; await saveSetting("wording", w); await log(c, "wording_reset", { key: i.key }); return { say: "The first wording is back" }; } },
  "budget.save": { super: true, run: async (c, i) => { const monthInr = i.monthInr === null || i.monthInr === "" ? 0 : int(i.monthInr, 0, 1_000_000, "Write whole rupees."), warnPct = int(i.warnPct, 10, 100, "Choose from 10 to 100 percent."); await saveSetting("ai_budget", { monthInr, warnPct, stopFree: i.stopFree === true }); await log(c, "budget", { monthInr, warnPct, stopFree: i.stopFree === true }); return { say: monthInr ? `Budget set to ${inr(monthInr)} a month` : "No budget is set" }; } },

  // ---------- running Proveo
  "job.run": { super: true, run: async (c, i) => {
    const name = str(i.job, 30), load = JOBS[name]; if (!load) throw new Refuse("Unknown job.");
    const r = await (await load()).GET(new Request(`${SITE}/api/cron/${name}`, { headers: { "x-proveo-run": runMark(), "x-proveo-run-by": c.user.email || "admin" } })); await log(c, "job_run", { job: name });
    if (!r.ok) throw new Refuse("The job ran but didn't finish. Its line below says why."); return { say: "Done. The line below says what it did" };
  } },
  "error.fixed": { run: async (c, i) => { const on = i.on !== false, { data } = await c.admin.from("app_errors").update(on ? { status: "fixed", fixed_at: new Date().toISOString(), fixed_by: c.user.email || null } : { status: "open", fixed_at: null, fixed_by: null }).eq("id", uuid(i.id)).select("title"); if (!data?.length) throw new Refuse("This problem wasn't found."); await log(c, on ? "error_fixed" : "error_open", { title: data[0].title }); return { say: on ? "Marked as fixed. It opens again if it comes back" : "Open again" }; } },
  "privacy.add": { run: async (c, i) => { const email = str(i.email, 200).toLowerCase(), kind = String(i.kind); if (!EMAIL.test(email)) throw new Refuse("Write a full email address."); if (!["copy", "delete", "correct", "other"].includes(kind)) throw new Refuse("What did they ask for?"); const { data: p } = await c.admin.from("profiles").select("id").eq("email", email).maybeSingle(); ok(await c.admin.from("privacy_requests").insert({ email, user_id: p?.id || null, kind, status: "open", due_at: new Date(Date.now() + 7 * 86_400_000).toISOString(), note: str(i.note, 1000) || null, source: str(i.source, 30) || "email" })); await log(c, "privacy_add", { kind }, { id: p?.id, email }); return { say: p ? "Noted. It is linked to their account" : "Noted. No account uses this email" }; } },
  "privacy.done": { run: async (c, i) => { const { data } = await c.admin.from("privacy_requests").update({ status: "done", closed_at: new Date().toISOString(), by_email: c.user.email || null, note: need(i.note, "Write what you did.", 1000, 4) }).eq("id", uuid(i.id)).eq("status", "open").select("kind"); if (!data?.length) throw new Refuse("This request is already closed."); await log(c, "privacy_done", { kind: data[0].kind }); return { say: "Closed" }; } },

  // ---------- team
  "team.add": { super: true, run: async (c, i) => { const email = str(i.email, 200).toLowerCase(), level = i.level === "super" ? "super" : "support", { data: p } = await c.admin.from("profiles").select("id").eq("email", email).maybeSingle(); if (!p) throw new Refuse("No account uses this email. Ask them to sign in to Proveo once first."); if (p.id === c.user.id) throw new Refuse("You can't change your own access."); const { count } = await c.admin.from("org_members").select("id", { count: "exact", head: true }).eq("user_id", p.id); if (count) throw new Refuse("This account belongs to an employer. Use another email for admin work."); ok(await c.admin.from("profiles").update({ is_admin: true, admin_level: level }).eq("id", p.id)); await log(c, "admin_grant", { level }, { id: p.id, email }); return { say: "They can open the admin now" }; } },
  "team.remove": { super: true, run: async (c, i) => { const p = await person(c, i.id); if (p.id === c.user.id) throw new Refuse("You can't take away your own access."); ok(await c.admin.from("profiles").update({ is_admin: false, admin_level: null }).eq("id", p.id)); await turnOff(p.id); await log(c, "admin_revoke", {}, p); return { say: "Access taken away, and they are signed out of the admin" }; } },
  "team.reset": { super: true, run: async (c, i) => { const p = await person(c, i.id); if (p.id === c.user.id) throw new Refuse("Use the Security page for your own."); await turnOff(p.id); await log(c, "second_reset", {}, p); return { say: "They set up a new authenticator at their next visit" }; } },

  // ---------- websites. The builder app checks each step again and keeps its own history.
  "web.approve": { super: true, run: async (c, i) => { const r = await named({ act: "approve", id: i.id, seen: i.seen, by: c.user.email }); await log(c, "web_approve", { site: i.id, name: r.name }); return { say: `${r.name} is approved` }; } },
  "web.changes": { run: async (c, i) => { const r = await named({ act: "changes", id: i.id, note: need(i.note, "Write what they should change.", 600, 5), by: c.user.email }); await log(c, "web_changes", { site: i.id, name: r.name }); return { say: "Sent. They get it by email" }; } },
  "web.decline": { super: true, run: async (c, i) => { const r = await named({ act: "decline", id: i.id, note: need(i.note, "Write a line that they will read.", 600, 5), by: c.user.email }); await log(c, "web_decline", { site: i.id, name: r.name }); return { say: "Declined. They get your words by email" }; } },
  "web.hold": { super: true, run: async (c, i) => { const r = await named({ act: "hold", id: i.id, note: need(i.note, "Write a line that they will read.", 600, 5), by: c.user.email }); await log(c, "web_hold", { site: i.id, name: r.name }); return { say: `${r.name} is switched off` }; } },
  "web.release": { super: true, run: async (c, i) => { const r = await named({ act: "release", id: i.id, by: c.user.email }); await log(c, "web_release", { site: i.id, name: r.name }); return { say: `${r.name} is on again` }; } },
  "web.message": { run: async (c, i) => { const r = await named({ act: "message", id: i.id, note: need(i.note, "Write your message.", 1500, 2), by: c.user.email }); await log(c, "web_message", { site: i.id, name: r.name }); return { say: "Sent by email, and kept with the site" }; } },
  "web.days": { super: true, run: async (c, i) => { const days = int(i.days, 1, 60, "Choose from 1 to 60 days."), r = await named({ act: "days", id: i.id, days, by: c.user.email }); await log(c, "web_days", { site: i.id, name: r.name, days }); return { say: `${days} more free days` }; } },
  "web.second": { super: true, run: async (c, i) => { const r = await named({ act: "second-off", id: i.id }); await log(c, "web_second_off", { site: i.id, name: r.name }); return { say: "Their authenticator is off. We told them by email" }; } },
  "web.domain-check": { run: async (c, i) => { const r = await web<{ name: string; domain: string; state: keyof typeof DOMAIN_FOUND }>({ act: "domain-check", id: i.id }); if ("error" in r) throw new Refuse(r.error); await log(c, "web_domain_check", { site: i.id, name: r.name, state: r.state }); return { say: `${r.domain} ${DOMAIN_FOUND[r.state]}` }; } },
  "web.domain-set": { super: true, run: async (c, i) => { const domain = need(i.domain, "Type their domain, like rashmisalon.in.", 300, 4), r = await named({ act: "domain-set", id: i.id, domain, by: c.user.email }); await log(c, "web_domain_set", { site: i.id, name: r.name }); return { say: "Saved. The owner finds the steps on their page, under Address" }; } },
  "web.domain-drop": { super: true, run: async (c, i) => { const r = await named({ act: "domain-drop", id: i.id, by: c.user.email }); await log(c, "web_domain_drop", { site: i.id, name: r.name }); return { say: "Taken out. If you added it in Netlify, remove it there too" }; } },
  "web.erase": { super: true, run: async (c, i) => { const r = await named({ act: "erase", id: i.id, typed: str(i.typed, 60), by: c.user.email }); await c.admin.from("admin_notes").delete().eq("about", `site:${str(i.id, 40)}`); await log(c, "web_erase", { name: r.name }); return { say: `${r.name} is deleted`, go: "/admin/websites/sites" }; } },
  "web.price": { super: true, run: async (c, i) => { const price = int(i.price, 99, 15_000, "Choose from ₹99 to ₹15,000. Above that, UPI asks for a PIN every month."); await site({ act: "price", price }); await log(c, "web_price", { price }); return { say: `New sites pay ${inr(price)} a month` }; } },
  "web.accepting": { super: true, run: async (c, i) => { await site({ act: "accepting", on: i.on === true }); await log(c, "web_accepting", { on: i.on === true }); return { say: i.on === true ? "Applications are open" : "Applications are closed" }; } },
  "web.autopay": { super: true, run: async (c, i) => { const r = await named({ act: "autopay-stop", id: i.id, by: c.user.email }); await log(c, "web_autopay_stop", { site: i.id, name: r.name }); return { say: `Autopay is off for ${r.name}` }; } },
  "web.holiday": { super: true, run: async (c, i) => { await site(i.remove ? { act: "holiday", remove: str(i.remove, 10) } : { act: "holiday", day: need(i.day, "Pick the day.", 10, 10), name: need(i.name, "Name the holiday.", 60, 2) }); await log(c, "web_holiday"); return { say: i.remove ? "That day is a working day again" : "Saved. New promises skip that day" }; } },
  "web.kind": { super: true, run: async (c, i) => { const r = await named({ act: "kind", id: i.id, on: i.on === true }); await log(c, "web_kind", { kind: r.name, on: i.on === true }); return { say: `${r.name} ${i.on === true ? "can sign up" : "can only leave their interest"}` }; } },
  "web.interest": { run: async (c, i) => { await site({ act: "interest", id: i.id, ...(i.status ? { status: i.status } : {}), ...(i.note !== undefined ? { note: str(i.note, 1000) } : {}) }); if (i.status) await log(c, "web_interest", { status: i.status }); return { say: "Saved" }; } },
};
