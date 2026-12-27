import "server-only";
import { PRACTICE_USER } from "./flag";

// Made-up people for the practice copy. Nobody here exists: the surnames mean "sample" and every address ends in example.com.
export type Row = Record<string, unknown>;
export type Db = Record<string, Row[]>;

const FIRST = ["Asha", "Ravi", "Meera", "Imran", "Pooja", "Karan", "Neha", "Suresh", "Farah", "Vikram", "Divya", "Arjun", "Sneha", "Rahul", "Anita", "Joseph", "Kavita", "Nikhil", "Priti", "Sameer", "Lata", "Harsh", "Zoya", "Manoj", "Ritu", "Tejas", "Ishita", "Gaurav", "Nisha", "Alok", "Swati", "Deepak"];
const LAST = ["Namuna", "Udaharan", "Sample", "Drishtant", "Example"];
const ROLES = ["Team Leader, Customer Support", "KYC Analyst", "Customer Service Executive", "Operations Manager", "Business Analyst", "HR Executive", "Quality Analyst", "Data Entry Operator", "Sales Executive", "Software Tester"];
const SOURCES = ["google", "instagram", "direct", "whatsapp", "gussa-challenge", "linkedin", "facebook"];
const PAGES = ["/", "/gussa", "/pricing", "/interview-questions/team-leader", "/interview-questions/kyc-analyst", "/interview-questions", "/try", "/team-leader-kit", "/hire", "/colleges"];
const DAY = 86_400_000, HOUR = 3_600_000;

export function seed(at: number): Db {
  let s = 20261226;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const of = <T,>(l: readonly T[]): T => l[Math.floor(rnd() * l.length)];
  const iso = (ms: number) => new Date(ms).toISOString();
  let n = 1000;
  const id = () => `00000000-0000-4000-8000-${String(n++).padStart(12, "0")}`;
  const now = at;
  const db: Db = {};
  for (const t of ["profiles", "interviews", "interview_feedback", "payments", "support_tickets", "ticket_messages", "admin_actions", "app_settings", "ats_checks", "cv_builds", "cv_build_results", "organizations", "org_members", "org_roles", "cv_screens", "candidate_invites", "org_interview_reports", "org_share_links", "employer_requests", "org_pending_members", "org_billing_admin", "org_payments", "assessments", "certificates", "page_views", "org_bills", "guest_tries", "studio_enquiries", "admin_state", "admin_notes", "app_errors", "job_runs", "ai_usage", "email_log", "refunds", "privacy_requests"]) db[t] = [];

  const person = (over: Row): Row => ({
    id: id(), full_name: null, email: null, target_role: null, experience_level: "1-3", industry: "BPO", interview_language: "English", cv_file_path: null, cv_text: null, cv_summary: null, onboarded: true, created_at: iso(now), updated_at: iso(now),
    identity_name: null, cv_uploads_30d: 0, cv_window_start: null, credits_audio: 0, credits_video: 1, is_admin: false, blocked: false, admin_level: null, ats_credits: 0, english_credits: 0, email_optout: false, pass_until: null, pass_reports: 0, cv_credits: 0, interview_date: null,
    signup_source: "direct", signup_medium: null, signup_campaign: null, signup_landing: "/", team_notified_at: iso(now), ...over,
  });
  db.profiles.push(person({ id: PRACTICE_USER.id, full_name: "Sahil (practice)", email: PRACTICE_USER.email, is_admin: true, admin_level: "super", created_at: iso(now - 60 * DAY) }));
  db.profiles.push(person({ full_name: "Support Sample", email: "support-person@example.com", is_admin: true, admin_level: "support", created_at: iso(now - 20 * DAY) }));

  // ---------- people, interviews and payments, more of them as the weeks go by
  const people: Row[] = [];
  for (let d = 58; d >= 0; d--) {
    const howMany = d === 0 ? 2 : rnd() < 0.35 + (58 - d) / 70 ? int(1, d < 20 ? 3 : 2) : 0;
    for (let i = 0; i < howMany; i++) {
      const first = of(FIRST), last = of(LAST), when = now - d * DAY - int(1, 14) * HOUR, k = people.length;
      people.push(person({ full_name: `${first} ${last}`, identity_name: `${first} ${last}`, email: `${first}.${last}${k}@example.com`.toLowerCase(), target_role: of(ROLES), created_at: iso(d === 0 ? now - int(20, 200) * 60_000 : when), signup_source: of(SOURCES), cv_uploads_30d: int(0, 3), cv_text: "Sample CV text", onboarded: rnd() > 0.12 }));
    }
  }
  const pay = (p: Row, purpose: string, amount: number, when: number, over: Row = {}) => { const row: Row = { id: id(), user_id: p.id, interview_id: null, provider: "razorpay", provider_order_id: `order_practice${n}`, provider_payment_id: `pay_practice${n}`, amount_inr: amount, status: "paid", created_at: iso(when), purpose, cv_build_id: null, certificate_id: null, ...over }; db.payments.push(row); return row; };
  for (const p of people) {
    if (!p.onboarded) continue;
    const born = Date.parse(p.created_at as string), count = rnd() < 0.2 ? 0 : int(1, 4);
    let paidOne = false;
    for (let i = 0; i < count; i++) {
      const when = born + (0.3 + i * rnd() * 6) * DAY * (i ? 1 : 0.1) + int(5, 90) * 60_000;
      if (when > now - 10 * 60_000) break;
      const mode = i === 0 && rnd() < 0.6 ? "text" : of(["audio", "video", "video", "text"] as const), r = rnd();
      const status = r < 0.72 ? "completed" : "in_progress", price = mode === "audio" ? 79 : mode === "video" ? 149 : 0;
      const qs = Array.from({ length: 6 }, (_, q) => ({ id: `q${q + 1}`, question: "Sample question" })), done = status === "completed" ? 6 : int(0, 5);
      const iv: Row = {
        id: id(), user_id: p.id, mode, status, target_role: p.target_role, questions: r > 0.95 ? [] : qs, answers: Object.fromEntries(qs.slice(0, done).map((q) => [q.id, { text: "Sample answer" }])), overall_score: status === "completed" ? int(38, 91) : null,
        price_inr: price, paid: price === 0, created_at: iso(when), completed_at: status === "completed" ? iso(when + int(9, 26) * 60_000) : null, org_id: null, invite_id: null, integrity: {}, nudge1_at: null, nudge2_at: null, scoring_at: status === "completed" || r > 0.93 ? iso(when + 8 * 60_000) : null, team_notified_at: null,
      };
      if (status === "completed" && price && rnd() < 0.42) { iv.paid = true; pay(p, "unlock", paidOne ? price : 19, when + 40 * 60_000, { interview_id: iv.id }); paidOne = true; }
      db.interviews.push(iv);
    }
    if (rnd() < 0.09) { pay(p, "week_pass", 299, born + 1.2 * DAY > now ? now - HOUR : born + 1.2 * DAY); Object.assign(p, { pass_until: iso(born + 8.2 * DAY), pass_reports: 6 }); }
    if (rnd() < 0.07) pay(p, "tl_kit", 149, Math.min(now - 2 * HOUR, born + 2 * DAY));
    if (rnd() < 0.06) pay(p, "pack_video5", 549, Math.min(now - 3 * HOUR, born + 3 * DAY));
    if (rnd() < 0.05) pay(p, "verified", 149, Math.min(now - 5 * HOUR, born + 4 * DAY));
    if (rnd() < 0.18) { const [what, price] = of<[string, number]>([["unlock", 149], ["unlock", 79], ["week_pass", 299], ["cv_build", 99]]); pay(p, what, price, Math.min(now - 30 * 60_000, born + 0.5 * DAY), { status: "created", provider_payment_id: null }); }
  }
  db.profiles.push(...people);
  const some = (k: number) => people[Math.max(0, people.length - k)];

  // One payment that was taken but not delivered, and one that was refunded.
  const stuck = pay(some(7), "pack_audio5", 299, now - 2.4 * HOUR);
  const backed = db.payments.find((x) => x.status === "paid" && x.purpose === "week_pass") || stuck;
  backed.status = "refunded";
  db.refunds.push({ id: id(), payment_id: backed.id, user_id: backed.user_id, amount_inr: 299, reason: "Bought twice by mistake", status: "sent", provider_refund_id: "rfnd_practice1", by_email: PRACTICE_USER.email, created_at: iso(now - 9 * DAY) });

  // ---------- tickets, enquiries, privacy requests
  const ticket = (p: Row | null, subject: string, category: string, hours: number, talk: [boolean, string][], over: Row = {}) => {
    const t: Row = { id: id(), user_id: p?.id ?? null, email: p?.email ?? "walkin@example.com", subject, category, interview_id: null, status: "open", unread_by_user: false, unread_by_admin: true, created_at: iso(now - hours * HOUR), updated_at: iso(now - (hours * HOUR) / (talk.length || 1)), org_id: null, kind: null, payload: null, email_token: `practice${n}`, source: p ? "web" : "email", contact_name: p?.full_name ?? "Leena Sample", ...over };
    db.support_tickets.push(t);
    talk.forEach(([admin, body], i) => db.ticket_messages.push({ id: id(), ticket_id: t.id, author_id: admin ? PRACTICE_USER.id : (p?.id ?? null), is_admin: admin, body, created_at: iso(now - hours * HOUR + (i * hours * HOUR) / talk.length), source: p ? "web" : "email", message_id: null, author_email: null }));
    return t;
  };
  ticket(some(3), "Refund for my video report, please", "payment", 5, [[false, "Hello, I paid ₹149 twice for the same video interview. One payment was from my UPI and the bank shows both. Please refund one."]]);
  ticket(some(9), "Microphone not working on Android", "technical", 19, [[false, "The interview starts but it says it can't hear me. Phone is a Galaxy A54 with Chrome."], [true, "Thanks for writing. Could you check that Chrome is allowed to use the microphone, and tell me what you see?"], [false, "It is allowed. Still the same."]], { status: "in_progress" });
  ticket(null, "Do you have group prices for our college?", "other", 30, [[false, "We have 120 final-year students. Is there a group price for the English test and one interview each?"]]);
  ticket(some(14), "My name is spelled wrong", "account", 52, [[false, "My CV says Neha but the site locked Nehaa."], [true, "Fixed. Upload your CV once more and it will read the right name."]], { status: "in_progress", unread_by_admin: false });
  ticket(some(20), "Great experience", "feedback", 100, [[false, "The Gussa Test is addictive. My whole team tried it."], [true, "That made our day. Thank you!"]], { status: "resolved", unread_by_admin: false });
  ticket(some(25), "Report took long to load", "report", 160, [[false, "It took two minutes to open."], [true, "Thank you for telling us. It should be quick now."]], { status: "resolved", unread_by_admin: false });
  for (const [name, business, needs, hours, message] of [["Dr. Leela Namuna", "Namuna Skin Clinic", ["Clinic page"], 8, "We need a simple site with our rate list before the new rules start."], ["Omkar Udaharan", "Udaharan Caterers", ["Website"], 60, "A small site with photos and a WhatsApp button."], ["Tina Sample", null, ["Not sure yet"], 220, "I run dance classes at home and want people to find me."]] as const)
    db.studio_enquiries.push({ id: id(), created_at: iso(now - hours * HOUR), name, business, email: `${name.split(" ").at(-2)!.toLowerCase()}@example.com`, phone: "+91 00000 00000", needs: [...needs], message, page: "/enquire", emailed: true, status: hours > 200 ? "contacted" : "new" });
  db.privacy_requests.push(
    { id: id(), created_at: iso(now - 3 * DAY), email: some(12).email, user_id: some(12).id, kind: "copy", status: "open", due_at: iso(now + 4 * DAY), note: "Asked by email for a copy of everything we hold.", closed_at: null, by_email: null, source: "email" },
    { id: id(), created_at: iso(now - 26 * DAY), email: "left-already@example.com", user_id: null, kind: "delete", status: "done", due_at: iso(now - 19 * DAY), note: "Account and CV removed.", closed_at: iso(now - 25 * DAY), by_email: PRACTICE_USER.email, source: "ticket" },
  );

  // ---------- employers
  const org = (name: string, plan: string, over: Row) => { const o: Row = { id: id(), name, slug: name.toLowerCase().replace(/\W+/g, "-"), status: "active", plan, included_interviews: 100, included_screens: 1000, used_interviews: 0, used_screens: 0, period_start: iso(now - 12 * DAY), created_at: iso(now - 40 * DAY), period_end: iso(now + 18 * DAY), cancel_at: null, autopay: false, autopay_ref: null, pending_plan: null, pending_effective: null, payment_status: "paid", last_paid_at: iso(now - 12 * DAY), overage_due_inr: 0, included_tests: 0, used_tests: 0, billing_cycle: "monthly", self_serve: true, overage_billed_inr: 0, ...over }; db.organizations.push(o); return o; };
  const orgs = [
    org("Sample Outsourcing", "starter", { used_interviews: 84, used_screens: 610, autopay: true, autopay_ref: "sub_practice1" }),
    org("Drishtant Retail", "trial", { included_interviews: 5, included_screens: 25, included_tests: 10, used_interviews: 3, used_screens: 21, period_end: iso(now + 4 * DAY), created_at: iso(now - 10 * DAY), payment_status: "none", last_paid_at: null }),
    org("Udaharan Staffing", "growth", { included_interviews: 300, included_screens: 3000, used_interviews: 122, used_screens: 1430, payment_status: "due", period_end: iso(now + 2 * DAY) }),
    org("Namuna Foods", "payg", { status: "suspended", included_interviews: 50, included_screens: 500, used_interviews: 50, used_screens: 188, period_end: null, payment_status: "none" }),
  ];
  orgs.forEach((o, i) => {
    const boss = person({ full_name: `${FIRST[i * 3]} ${LAST[i]}`, email: `hr${i + 1}@example.com`, created_at: o.created_at, signup_source: "direct" });
    db.profiles.push(boss);
    db.org_members.push({ id: id(), org_id: o.id, user_id: boss.id, role: "owner", created_at: o.created_at });
    for (let r = 0; r < 3 - (i % 2); r++) {
      const role: Row = { id: id(), org_id: o.id, title: of(ROLES), jd_text: null, questions: [], questions_locked: r === 0, threshold: 70, created_by: boss.id, created_at: iso(now - int(3, 30) * DAY), question_mode: "random", interview_mode: "video", areas: [], ends_at: iso(now + 14 * DAY), closed_at: null, cvs_deleted_at: null };
      db.org_roles.push(role);
      for (let c = 0; c < int(4, 18); c++) db.cv_screens.push({ id: id(), org_role_id: role.id, candidate_name: `${of(FIRST)} ${of(LAST)}`, candidate_email: `cand${n}@example.com`, storage_path: null, match_pct: int(30, 95), summary: null, missing_must_haves: [], status: of(["screened", "invited", "completed"]), created_at: iso(now - int(0, 25) * DAY), cv_text: null, decision: of([null, "shortlisted", null]), rating: null, notes: null, decided_at: null });
    }
    if (o.last_paid_at) db.org_payments.push({ id: id(), org_id: o.id, user_id: boss.id, plan: o.plan, amount_inr: o.plan === "growth" ? 11999 : 4999, gst_inr: 0, provider_order_id: `order_orgpractice${i}`, provider_payment_id: `pay_orgpractice${i}`, status: "paid", period_for: o.last_paid_at, created_at: o.last_paid_at });
    db.org_billing_admin.push({ org_id: o.id, override_until: null, override_reason: null, override_by: null, price_override_inr: null, seats_override: null, updated_at: iso(now) });
  });
  const request = (company: string, who: string, hours: number, status: string, message: string) => db.employer_requests.push({ id: id(), company, contact_name: who, email: `${who.split(" ")[0].toLowerCase()}@example.com`, phone: "+91 00000 00000", team_size: "51-200", hiring_volume: "10-25 a month", message, status, admin_notes: null, org_id: null, created_at: iso(now - hours * HOUR), updated_at: iso(now - hours * HOUR) });
  request("Example Logistics", "Harsh Example", 11, "new", "We hire 20 warehouse supervisors a quarter and want first-round interviews done by AI.");
  request("Sample Hospital Group", "Anita Sample", 70, "contacted", "Looking at spoken English tests for front desk staff.");

  // ---------- visits and free tries
  for (let d = 59; d >= 0; d--) {
    const visits = Math.round((9 + (59 - d) * 0.62) * (0.7 + rnd() * 0.65) * (d === 0 ? 0.6 : 1)), start = now - d * DAY;
    for (let v = 0; v < visits; v++) {
      const source = of(SOURCES), device = rnd() < 0.78 ? "mobile" : "desktop", when = start - int(0, d === 0 ? 600 : 1300) * 60_000, more = rnd() < 0.45 ? int(1, 3) : 0;
      for (let k = 0; k <= more; k++) db.page_views.push({ id: n++, created_at: iso(when + k * 40_000), path: k ? of(PAGES) : of(PAGES.slice(0, 7)), landing: k === 0, source, medium: null, campaign: null, ref_host: null, device, country: "IN" });
    }
    if (d < 34) for (let t = 0; t < int(1, 2 + Math.round((34 - d) / 4)); t++) {
      const call = d < 14 && rnd() < 0.7, fin = rnd() < 0.62;
      db.guest_tries.push({ id: id(), created_at: iso(start - int(0, 600) * 60_000), ip_hash: `practice${int(1, 400)}`, role: call ? `call:${of(["verma", "khanna", "pinto"])}:${of(["hi", "en"])}${rnd() < 0.2 ? ":challenge" : ""}#${int(2, 8)}.${fin ? 1 : 0}.${int(9000, 26000)}` : of(ROLES), score: fin ? int(28, 92) : null, source: of(SOURCES), user_id: rnd() < 0.15 ? some(int(1, 20)).id : null, claimed_at: null });
    }
  }

  // ---------- what the AI cost
  const FEATURES: [string, string, number, number, number][] = [["interview_questions", "claude-sonnet-5-5", 5200, 1500, 3], ["interview_feedback", "claude-sonnet-5-5", 7400, 3900, 2], ["cv_summary", "claude-haiku-5-5", 4100, 700, 2], ["guest_try_feedback", "claude-haiku-5-5", 1300, 600, 2], ["cv_screen", "claude-haiku-5-5", 5600, 900, 5], ["gussa_call", "claude-haiku-5-5", 21000, 5200, 3], ["ats_report", "claude-sonnet-5-5", 4800, 1700, 1]];
  const RATE: Record<string, [number, number]> = { "claude-sonnet-5-5": [2, 10], "claude-haiku-5-5": [0.1, 0.5] };
  for (let d = 40; d >= 0; d--) for (const [feature, model, i, o, per] of FEATURES) for (let k = 0; k < int(0, Math.max(1, Math.round((per * (44 - d)) / 24))); k++) {
    const input = Math.round(i * (0.7 + rnd() * 0.6)), output = Math.round(o * (0.6 + rnd() * 0.8)), ok = rnd() > 0.02;
    db.ai_usage.push({ id: n++, created_at: iso(now - d * DAY - int(0, 700) * 60_000), side: "interviews", feature, model, input, output, micro: Math.ceil(input * RATE[model][0] + output * RATE[model][1]), ms: int(1800, 19000), ok });
  }

  // ---------- emails, jobs, errors, history
  for (let d = 24; d >= 0; d--) for (let k = 0; k < int(1, 4); k++) {
    const p = some(int(1, Math.min(40, people.length))), [kind, subject] = of([["reminder", "Your interview feedback is ready"], ["reminder", "Your interview feedback is still waiting"], ["ticket", "[Proveo #A41F] Re: your question"], ["team", "Proveo: new sign-up"], ["kit", "Your Team Leader kit"]] as const);
    db.email_log.push({ id: n++, created_at: iso(now - d * DAY - int(10, 700) * 60_000), side: "interviews", kind, to_email: kind === "team" ? "support@proveo.in" : p.email, subject, status: rnd() < 0.04 ? "failed" : "sent", ref: null });
  }
  for (const e of db.studio_enquiries) db.email_log.push({ id: n++, created_at: e.created_at, side: "websites", kind: "team", to_email: "support@proveo.in", subject: `Studio enquiry: ${e.business || e.name} (${(e.needs as string[]).join(", ")})`, status: "sent", ref: e.id });
  for (let d = 13; d >= 0; d--) for (const [job, h, m, note] of [["billing", 3, 0, "Nothing due"], ["reminders", 4, 30, "2 reminders sent"], ["team-digest", 4, 30, "1 unfinished interview reported"], ["indexnow", 5, 0, "No page changed"]] as const) {
    const day = new Date(now - d * DAY), when = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h, m) + int(0, 50) * 60_000;
    if (when > now) continue;
    const ok = !(job === "reminders" && d === 5);
    db.job_runs.push({ id: n++, created_at: iso(when), side: "interviews", job, ms: int(300, 6200), ok, note: ok ? note : "The email service didn't answer", by_email: null });
  }
  const error = (key: string, title: string, detail: string, count: number, first: number, last: number, status = "open") => db.app_errors.push({ id: id(), key, side: "interviews", title, detail, count, status, first_at: iso(now - first * HOUR), last_at: iso(now - last * HOUR), fixed_at: status === "fixed" ? iso(now - last * HOUR + 2 * HOUR) : null, fixed_by: status === "fixed" ? PRACTICE_USER.email : null });
  error("ai:interview_feedback", "An interview report needed a second try", "The AI's answer was cut short. The second try worked, so the person got the report a little later.", 3, 60, 6);
  error("delivery:pack_audio5", "A payment was taken but not delivered", "5 Audio interviews, ₹299. The credits step didn't answer.", 1, 2.4, 2.4);
  error("mic:android", "The microphone didn't start", "Android 15, Chrome 143. Seen by 2 people.", 4, 90, 20);
  error("ai:start", "Interviews were not starting", "The AI service refused the request.", 11, 24 * 21, 24 * 3.6, "fixed");
  const did = (hours: number, action: string, target: Row | null, details: Row | null = null) => db.admin_actions.push({ id: id(), admin_id: action.startsWith("payment_") ? null : PRACTICE_USER.id, action, target_user: target?.id ?? null, target_email: target?.email ?? null, details, created_at: iso(now - hours * HOUR) });
  did(2.4, "payment_delivery_failed", some(7), { payment_id: stuck.id, purpose: "pack_audio5", amount_inr: 299 });
  did(19, "ticket_reply", some(9), { status: "in_progress" });
  did(26, "grant", some(11), { mode: "video", count: 1, note: null });
  did(31, "switch_off", null, { id: "typing_test" });
  did(33, "switch_on", null, { id: "typing_test" });
  did(52, "reset_identity", some(14), { previous: "Nehaa Sample" });
  did(75, "unlock_interview", some(16), {});
  did(120, "offer_start", null, { pct: 25, ends_at: iso(now + 20 * DAY) });
  did(9 * 24, "refund", db.profiles.find((x) => x.id === backed.user_id) || null, { amount_inr: 299, reason: "Bought twice by mistake" });
  did(24 * 25, "privacy_done", null, { kind: "delete" });

  db.app_settings.push(
    { key: "launch_offer", value: { pct: 25, ends_at: iso(now + 20 * DAY) }, updated_at: iso(now) },
    { key: "switches", value: { kit_sales: true }, updated_at: iso(now) },
    { key: "ai_budget", value: { monthInr: 1500, warnPct: 80, stopFree: false }, updated_at: iso(now) },
  );
  db.admin_state.push({ user_id: PRACTICE_USER.id, second: null, v: 0, alerts_seen_at: iso(now - 20 * HOUR), alerts_done: [], last_in_at: iso(now - 3 * HOUR) });
  return db;
}
