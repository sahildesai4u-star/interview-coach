import { logAdminAction, requireAdmin, type Ctx } from "@/lib/admin";
import { all, per } from "@/lib/admin/all";
import { DAY, dayKey, dayStart } from "@/lib/admin/ist";
import { interviewWeeks, websiteWeeks, type Weeks } from "@/lib/admin/numbers";
import { PURPOSE } from "@/lib/admin/refund";
import { sayLog } from "@/lib/admin/say-log";
import { excel, type Tab } from "@/lib/admin/sheet-file";
import { allow } from "@/lib/rate-limit";
import { ORG_PLANS, type OrgPlan } from "@/lib/config";
import { DOMAIN_IS } from "@/lib/domain-words";
import { HAND_SITES } from "@/lib/hand-sites";
import { overview } from "@/lib/websites";
import type { Overview } from "@/lib/websites-types";

export const maxDuration = 60;
type Admin = Ctx["admin"];
type Row = Record<string, string & number & null>;
const weeks = (w: Weeks): Tab[] => [{ name: "Week by week", head: ["What", ...w.labels], rows: w.metrics.map((m) => [m.label + (m.money ? " (rupees)" : ""), ...m.values]) }];
const names = async (admin: Admin) => new Map((await all<Row>(() => admin.from("profiles").select("id, full_name, email").order("id"))).map((p) => [String(p.id), p]));
const sites = async () => { const o = await overview(); if ("error" in o) throw new Error(o.error); return o as Overview; };
const dayTime = (t: string | number) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const day = (ms: number | null) => (ms ? dayTime(ms) : "");

/** Each list as an Excel file. Lists that name people leave a line in the change log. */
const FILES: Record<string, { name: string; people?: boolean; make: (admin: Admin, q: URLSearchParams) => Promise<Tab[]> }> = {
  "weekly-interviews": { name: "interviews-weekly", make: async (a) => weeks(await interviewWeeks(a, 12)) },
  "weekly-websites": { name: "websites-weekly", make: async () => weeks(websiteWeeks(await sites(), 12)) },
  people: { name: "people", people: true, make: async (a) => { const [p, m, pay] = await Promise.all([all<Row>(() => a.from("profiles").select("id, full_name, email, target_role, experience_level, created_at, signup_source, credits_video, credits_audio, blocked, onboarded").eq("is_admin", false).order("created_at", { ascending: false })), all<Row>(() => a.from("org_members").select("user_id").order("id")), all<Row>(() => a.from("payments").select("user_id, amount_inr").eq("status", "paid").order("id"))]), staff = new Set(m.map((x) => x.user_id)), paid = per(pay, (x) => x.user_id); return [{ name: "People", head: ["Name", "Email", "Preparing for", "Experience", "Joined", "Came from", "Video credits", "Audio credits", "Paid (rupees)", "Finished signing up", "Blocked"], rows: p.filter((x) => !staff.has(x.id)).map((x) => [x.full_name, x.email, x.target_role, x.experience_level, dayTime(x.created_at), x.signup_source, x.credits_video, x.credits_audio, (paid.get(x.id) || []).reduce((n, y) => n + y.amount_inr, 0), x.onboarded ? "Yes" : "No", x.blocked ? "Yes" : ""]) }]; } },
  interviews: { name: "interviews", people: true, make: async (a) => { const [i, n] = await Promise.all([all<Row>(() => a.from("interviews").select("id, user_id, mode, status, target_role, overall_score, price_inr, paid, created_at, completed_at, org_id").order("created_at", { ascending: false })), names(a)]); return [{ name: "Interviews", head: ["Name", "Email", "Kind", "Role", "State", "Score", "Price", "Paid", "Started", "Finished", "For an employer"], rows: i.map((x) => [n.get(x.user_id)?.full_name, n.get(x.user_id)?.email, x.mode, x.target_role, x.status === "completed" ? "Finished" : "Not finished", x.overall_score, x.price_inr, x.price_inr ? (x.paid ? "Yes" : "No") : "Free", dayTime(x.created_at), x.completed_at ? dayTime(x.completed_at) : "", x.org_id ? "Yes" : ""]) }]; } },
  payments: { name: "payments", people: true, make: async (a) => { const [p, n, r] = await Promise.all([all<Row>(() => a.from("payments").select("*").order("created_at", { ascending: false })), names(a), all<Row>(() => a.from("refunds").select("payment_id, amount_inr, reason, status, created_at").order("created_at", { ascending: false }))]); return [{ name: "Payments", head: ["When", "Name", "Email", "What", "Rupees", "State", "Razorpay payment", "Razorpay order"], rows: p.map((x) => [dayTime(x.created_at), n.get(x.user_id)?.full_name, n.get(x.user_id)?.email, PURPOSE[x.purpose] || x.purpose, x.amount_inr, x.status === "created" ? "not finished" : x.status, x.provider_payment_id, x.provider_order_id]) }, { name: "Refunds", head: ["When", "Rupees", "Why", "State"], rows: r.map((x) => [dayTime(x.created_at), x.amount_inr, x.reason, x.status]) }]; } },
  employers: { name: "employers", people: true, make: async (a) => { const [o, m, n] = await Promise.all([all<Row>(() => a.from("organizations").select("*").order("created_at", { ascending: false })), all<Row>(() => a.from("org_members").select("org_id, user_id, role").order("id")), names(a)]); return [{ name: "Employers", head: ["Company", "Owner", "Plan", "State", "Interviews used", "Interviews included", "CVs used", "CVs included", "Next date", "Payment", "Autopay", "Since"], rows: o.map((x) => [x.name, n.get(m.find((y) => y.org_id === x.id && y.role === "owner")?.user_id || "")?.email, ORG_PLANS[x.plan as unknown as OrgPlan]?.label || x.plan, x.status, x.used_interviews, x.included_interviews, x.used_screens, x.included_screens, x.period_end ? dayTime(x.period_end) : "", x.payment_status, x.autopay ? "On" : "Off", dayTime(x.created_at)]) }]; } },
  activity: { name: "change-log", people: true, make: async (a) => { const [l, n] = await Promise.all([all<Row>(() => a.from("admin_actions").select("*").order("created_at", { ascending: false }), 20_000), names(a)]); return [{ name: "Change log", head: ["When", "What", "More", "About", "By"], rows: l.map((x) => { const s = sayLog({ action: x.action, details: x.details }); return [dayTime(x.created_at), s.title, s.more, x.target_email, x.admin_id ? n.get(x.admin_id)?.email : "Proveo itself"]; }) }]; } },
  visitors: { name: "visitors", make: async (a, q) => { const n = [7, 90].includes(Number(q.get("days"))) ? Number(q.get("days")) : 30, from = new Date(dayStart(dayKey(Date.now() - (n - 1) * DAY))).toISOString(), v = await all<Row>(() => a.from("page_views").select("created_at, path, source, medium, campaign, device").eq("landing", true).gte("created_at", from).order("id")); return [{ name: "Visits", head: ["Day", "First page", "Source", "Medium", "Campaign", "Device"], rows: v.map((x) => [dayKey(x.created_at), x.path, x.source, x.medium, x.campaign, x.device]) }]; } },
  sites: { name: "websites", people: true, make: async () => { const o = await sites(); return [{ name: "Sites", head: ["Business", "What they run", "Kind", "In their own words", "Address", "Own domain", "Own domain is", "State", "Owner", "Email", "Phone", "Area", "Applied", "Sent for approval", "Approved", "Turned on", "Free days end", "Autopay", "Price a month", "Paid so far", "AI cost (dollars)"], rows: [...o.sites.map((s) => [s.name, s.group, s.other ? "" : s.kind, s.other, s.address, s.domain?.name ?? "", s.domain ? DOMAIN_IS[s.domain.state] : "", s.label, s.owner.name, s.owner.email, s.owner.phone, s.owner.area, day(s.createdAt), day(s.submittedAt), day(s.approvedAt), day(s.openedAt), day(s.trialEndsAt), s.autopay, s.priceInr, s.charges.reduce((n, c) => n + c.inr, 0), Math.round(s.ai.micro / 1e4) / 100]), ...HAND_SITES.map((s) => [s.name, s.group, s.kind, "", s.address, "", "", `${s.label}, made by hand`, "", "", "", s.area])] }]; } },
  "web-payments": { name: "website-payments", people: true, make: async () => { const o = await sites(); return [{ name: "Payments", head: ["When", "Business", "Address", "Rupees", "Payment number"], rows: o.sites.flatMap((s) => s.charges.map((c) => ({ s, c }))).sort((a, b) => b.c.at - a.c.at).map(({ s, c }) => [dayTime(c.at), s.name, s.address, c.inr, c.id]) }]; } },
  interest: { name: "interest-list", people: true, make: async () => { const o = await sites(); return [{ name: "Interest list", head: ["When", "Name", "Business", "What they run", "In their own words", "Area", "Phone", "Email", "When they want it", "What they wrote", "Step", "Note"], rows: o.interest.map((x) => [day(x.at), x.name, x.business, x.group, x.other, x.area, x.phone, x.email, { now: "As soon as they can", months: "In a month or two", look: "Just looking" }[x.when], x.words, x.status, x.note]) }]; } },
};

export async function GET(req: Request) {
  const ctx = await requireAdmin();
  if (!ctx) return new Response("Not found", { status: 404 });
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return new Response("Not found", { status: 404 });
  if (!allow(`export:${ctx.user.id}`, 20, 300)) return new Response("Too many downloads. Please wait a few minutes.", { status: 429 });
  const q = new URL(req.url).searchParams, what = q.get("what") || "", { admin } = ctx, today = dayKey(Date.now()), save = (type: string, name: string) => ({ "Content-Type": type, "Content-Disposition": `attachment; filename="proveo-${name}-${today}.${type.includes("json") ? "json" : "xlsx"}"`, "Cache-Control": "private, no-store" });
  if (what === "person") {
    const id = q.get("id") || ""; if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
    const { data: p } = await admin.from("profiles").select("*").eq("id", id).maybeSingle(); if (!p) return new Response("Not found", { status: 404 });
    const mine = (t: string) => admin.from(t).select("*").eq("user_id", id).then((r) => r.data || []), [interviews, reports, payments, tickets, tests, checks, rewrites, certificates] = await Promise.all(["interviews", "interview_feedback", "payments", "support_tickets", "assessments", "ats_checks", "cv_builds", "certificates"].map(mine)), { data: messages } = tickets.length ? await admin.from("ticket_messages").select("*").in("ticket_id", tickets.map((t) => t.id)) : { data: [] };
    await logAdminAction(admin, { adminId: ctx.user.id, action: "download", targetUser: id, targetEmail: p.email, details: { what: "a copy of this person's data" } });
    // What only the team wrote, and keys that open things, are not part of the person's own data.
    const { is_admin, admin_level, team_notified_at, ...profile } = p; void is_admin; void admin_level; void team_notified_at; for (const t of tickets) delete t.email_token;
    return new Response(JSON.stringify({ made: new Date().toISOString(), profile, interviews, reports, payments, tickets, messages, tests, checks, rewrites, certificates }, null, 2), { headers: save("application/json", "personal-data") });
  }
  const f = Object.hasOwn(FILES, what) ? FILES[what] : null; if (!f) return new Response("Not found", { status: 404 });
  try {
    const file = excel(await f.make(admin, q));
    if (f.people) await logAdminAction(admin, { adminId: ctx.user.id, action: "download", details: { what: f.name.replace(/-/g, " ") } });
    return new Response(file as unknown as BodyInit, { headers: save("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", f.name) });
  } catch (e) { console.error("Export", what, (e as Error).message); return new Response("This file couldn't be made just now. Please try again.", { status: 503 }); }
}
