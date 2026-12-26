export const APP_NAME = "Proveo";
// Public contact email. Leave unset to point people to the Help page instead.
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "";
export const BUSINESS_NAME = process.env.NEXT_PUBLIC_BUSINESS_NAME || "Sahil Surendra Desai";
export const BUSINESS_ADDRESS = process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "Navi Mumbai, Maharashtra, India";

export type InterviewMode = "text" | "audio" | "video";

export const MODES: Record<
  InterviewMode,
  { label: string; priceInr: number; blurb: string; available: boolean; features: string[] }
> = {
  text: {
    label: "Chat interview",
    priceInr: 0,
    blurb: "Type your answers. Free practice with full feedback.",
    available: true,
    features: ["Questions from your CV", "Answer quality & structure", "Better sample answers"],
  },
  audio: {
    label: "Audio interview",
    priceInr: 79,
    blurb: "Speak your answers out loud, like a phone round.",
    available: true,
    features: ["Everything in Chat", "Pace (words per minute)", "Pauses & hesitation", "Filler words (um, basically…)", "Tone & energy", "7-day prep plan"],
  },
  video: {
    label: "Video interview",
    priceInr: 149,
    blurb: "Full mock interview on camera, like a video panel.",
    available: true,
    features: ["Everything in Audio", "Eye contact", "Posture", "Hand gestures & fidgeting", "Facial expression & composure", "7-day prep plan"],
  },
};

/** Packs: prepaid interviews. Credits are used automatically when starting that interview type. */
export const PACKS = {
  pack_audio5: { label: "5 Audio interviews", mode: "audio" as const, count: 5, priceInr: 299, saveInr: 96 },
  pack_video5: { label: "5 Video interviews", mode: "video" as const, count: 5, priceInr: 549, saveInr: 196 },
};
export type PackId = keyof typeof PACKS;

export const EXPERIENCE_LEVELS = [
  { value: "fresher", label: "Fresher (0–1 yr)" },
  { value: "1-3", label: "1–3 years" },
  { value: "3-6", label: "3–6 years" },
  { value: "6-10", label: "6–10 years" },
  { value: "10+", label: "10+ years" },
];

export const CV_BUILD_PRICE = 99;
/** One extra ATS score check in CV Studio, after the free one for the week. */
export const ATS_CHECK_PRICE = 19;
/** A candidate's first ever paid report costs this much (once per account), to make the first payment easy. */
export const FIRST_REPORT_PRICE = 19;
/** Interview Week Pass: for someone with a real interview coming up. */
export const WEEK_PASS = { priceInr: 299, days: 7, reports: 10, cvRewrites: 1, englishTests: 1 };
/** Proveo Verified: a shareable certificate of a candidate's English band and best interview score. */
export const VERIFIED_PRICE = 149;
/** Free ATS checks per account per rolling 30 days. */
export const ATS_FREE_PER_MONTH = 1;
/** Length of the free-check window, in days. */
export const ATS_FREE_WINDOW_DAYS = 30;
export const QUESTIONS_PER_INTERVIEW = 6;
export const MAX_CV_BYTES = 4 * 1024 * 1024; // Vercel request bodies are capped near 4.5 MB
export const MAX_CV_UPLOADS_30D = 5;
export const MAX_ANSWER_SECONDS = 180;

// ---------- For Employers (recruiter side) ----------
/** A job posting runs for at most this many days (default 30). When it ends, its candidates' CVs are deleted. */
export const ROLE_MAX_DAYS = 45;
export const ROLE_DEFAULT_DAYS = 30;
export const ORG_MAX_CV_BYTES = 4 * 1024 * 1024; // Vercel request bodies are capped near 4.5 MB
export const ORG_SCREEN_BATCH = 5; // CVs screened per request (the browser sends batches in order)
export const ORG_SCREEN_BATCH_BYTES = 4 * 1024 * 1024;
export const ORG_DAILY_SCREEN_CAP = 500; // abuse guard per organization per rolling 24 hours
export const ORG_MIN_QUESTIONS = 6; // a bank needs at least one question per area
export const ORG_MAX_QUESTIONS = 30;
export const ORG_DEFAULT_THRESHOLD = 70;

// Question bank: AI drafts BANK_AREAS x BANK_PER_AREA (18) questions per role. Each invited candidate's pool is the
// bank plus CV_FOLLOW_UPS questions about their own CV (20); they are asked an intro, BANK_DRAW questions covering
// every area, and the CV follow-ups: 11 of 21, about 52%.
export const BANK_AREAS = 6;
export const BANK_PER_AREA = 3;
export const BANK_DRAW = 8;
export const CV_FOLLOW_UPS = 2;
export const INTRO_QUESTION = "To start, please introduce yourself briefly and tell us why this role interests you.";
export const INVITE_DAYS = 14;
export const REMIND_AFTER_DAYS = 3;
export const SHARE_LINK_DAYS = 7;

/** Employer plans (shown on the public pricing page, the employer billing page and admin). */
export const ORG_PLANS = {
  trial: { label: "Free trial", priceInr: 0, period: "14 days", interviews: 5, screens: 25, tests: 10, overInterview: 0, overScreen: 0, selfServe: true, seats: 1, bestFor: "Trying Proveo on one real opening. Starts instantly, no card needed." },
  tests: { label: "Tests only", priceInr: 1999, period: "month", interviews: 0, screens: 0, tests: 150, overInterview: 0, overScreen: 0, selfServe: true, seats: 2, bestFor: "Screening spoken English and aptitude before you interview. 150 tests a month." },
  starter: { label: "Starter", priceInr: 4999, period: "month", interviews: 100, screens: 1000, overInterview: 40, overScreen: 2, tests: 0, selfServe: true, seats: 1, bestFor: "A single recruiter or founder hiring regularly." },
  growth: { label: "Growth", priceInr: 11999, period: "month", interviews: 300, screens: 3000, overInterview: 40, overScreen: 2, tests: 0, selfServe: true, seats: 5, bestFor: "A small HR team hiring across several openings at once." },
  payg: { label: "Pay as you go", priceInr: 2499, period: "one-off", interviews: 50, screens: 500, overInterview: 40, overScreen: 2, tests: 0, selfServe: true, seats: 1, bestFor: "A one-off hiring drive. No monthly commitment, no autopay." },
  founding: { label: "Founding partner", priceInr: 5999, period: "month", interviews: 100, screens: 1000, overInterview: 30, overScreen: 2, tests: 0, selfServe: false, seats: 5, bestFor: "Early customers we work with closely. Set by an admin only; discounted rate in return for feedback." },
  enterprise: { label: "Enterprise", priceInr: 0, period: "custom", interviews: 0, screens: 0, overInterview: 0, overScreen: 0, tests: 0, selfServe: false, seats: 25, bestFor: "Large teams that need custom volumes, SSO or invoicing. Price and allowance agreed per customer." },
} as const;
export type OrgPlan = keyof typeof ORG_PLANS;
/** One-off employer test pack (no subscription). */
export const TEST_PACK = { priceInr: 999, tests: 30 };
/** Annual billing: pay for this many months, get 12. */
export const ANNUAL_MONTHS_CHARGED = 10;

/** Employer logins (owner + recruiters) allowed per plan. An admin can raise it for one workspace. */
export const SEATS_NOTE = "Trial, Starter and Pay as you go are single-user; Growth, Founding partner and Enterprise allow several HR logins.";
/** GST added on top of employer plan prices when charging (set ORG_GST_PERCENT in Vercel; 0 while not GST registered, which is the default). */
export const ORG_GST_PERCENT = Number(process.env.ORG_GST_PERCENT ?? 0);
/** Days after the billing date before an unpaid workspace is paused for new work. */
export const BILLING_GRACE_DAYS = 3;

/**
 * Team Leader interview kit: a one-off download sold at /team-leader-kit. The files sit in the private "kits"
 * storage bucket and must never be added to this repository.
 */
export const TL_KIT = {
  purpose: "tl_kit",
  priceInr: 149,
  bucket: "kits",
  files: {
    phone: { path: "team-leader-kit-phone.pdf", name: "Team Leader Interview Kit (phone).pdf", label: "Phone PDF", note: "110 small pages, made to read on a phone" },
    print: { path: "team-leader-kit-print.pdf", name: "Team Leader Interview Kit (print).pdf", label: "Print PDF", note: "53 A4 pages" },
    excel: { path: "team-leader-kit-excel.xlsx", name: "Excel practice test.xlsx", label: "Excel practice test", note: "Opens in Excel or Google Sheets" },
  },
} as const;
export type KitFile = keyof typeof TL_KIT.files;

/** Feature switches an admin can turn off without a deploy (stored in app_settings as "switches"). One marked startsOff stays off until an admin turns it on. */
export const FEATURE_SWITCHES = {
  // ---- Candidate side
  audio_interviews: { side: "candidate", label: "Audio interviews", hint: "Candidates can start paid audio interviews." },
  video_interviews: { side: "candidate", label: "Video interviews", hint: "Candidates can start paid video interviews." },
  ats_checks: { side: "candidate", label: "CV Studio ATS checks", hint: "The free weekly and paid ATS score checks in CV Studio." },
  cv_rewrite: { side: "candidate", label: "CV rewrite (₹)", hint: "The paid ATS-friendly CV rewrite in CV Studio." },
  candidate_nudges: { side: "candidate", label: "Reminder emails", hint: "Soft reminder emails to candidates who finished an interview but haven't unlocked the report." },
  english_test: { side: "candidate", label: "Spoken English test", hint: "Candidates can take the spoken English test (one free per account, more are paid)." },
  typing_test: { side: "candidate", label: "Typing test", hint: "Candidates can take the free typing speed test." },
  gussa_test: { side: "candidate", label: "The Gussa Test", hint: "The angry customer call on the homepage and at /gussa. Free, no account. Turning it off brings the earlier homepage back." },
  kit_sales: { side: "candidate", label: "Team Leader kit sales (₹)", hint: "The buy button on /team-leader-kit. Starts off. Buyers can always download, even when this is off.", startsOff: true },
  // ---- Employer side
  employer_requests: { side: "employer", label: "Employer access requests", hint: "The public Request access form for employers." },
  employer_screening: { side: "employer", label: "Employer CV screening", hint: "Employers can upload and screen CVs." },
  employer_invites: { side: "employer", label: "Employer interview invites", hint: "Employers can invite screened candidates to AI interviews." },
  employer_direct_invites: { side: "employer", label: "Invite anyone by email", hint: "Employers can invite a person who has no CV screen straight to an AI interview." },
  employer_aptitude: { side: "employer", label: "Aptitude tests", hint: "Employers can send candidates an aptitude test." },
  employer_english: { side: "employer", label: "Spoken English tests", hint: "Employers can send candidates the spoken English test." },
  employer_typing: { side: "employer", label: "Typing tests", hint: "Employers can send candidates the typing speed test." },
  employer_team: { side: "employer", label: "Add HR colleagues", hint: "Workspace owners can add and remove HR logins." },
  employer_sharing: { side: "employer", label: "Share links", hint: "Employers can share a candidate report with a colleague by link." },
  employer_online_payments: { side: "employer", label: "Online plan payments and autopay", hint: "Employers can pay their plan and set up autopay from Plan & usage." },
  employer_plan_requests: { side: "employer", label: "Plan change and cancellation", hint: "Employers can change plan or cancel from Plan & usage (each raises a ticket)." },
} as const;
export type SwitchId = keyof typeof FEATURE_SWITCHES;

/** The prices the owner can change from the admin. The numbers here are the starting prices; a changed one is kept in app_settings under "prices". */
export const PRICE_LIST = {
  audio: { label: "Audio interview report", start: MODES.audio.priceInr },
  video: { label: "Video interview report", start: MODES.video.priceInr },
  firstReport: { label: "First paid report", start: FIRST_REPORT_PRICE },
  pack_audio5: { label: PACKS.pack_audio5.label, start: PACKS.pack_audio5.priceInr },
  pack_video5: { label: PACKS.pack_video5.label, start: PACKS.pack_video5.priceInr },
  weekPass: { label: "Interview Week Pass", start: WEEK_PASS.priceInr },
  cvBuild: { label: "CV rewrite", start: CV_BUILD_PRICE },
  atsCheck: { label: "Extra ATS check", start: ATS_CHECK_PRICE },
  englishTest: { label: "Extra spoken English test", start: 99 }, // the same as ENGLISH_TEST_PRICE below
  verified: { label: "Proveo Verified certificate", start: VERIFIED_PRICE },
  kit: { label: "Team Leader interview kit", start: TL_KIT.priceInr },
} as const;
export type PriceKey = keyof typeof PRICE_LIST;

/** Spoken English test: one free per candidate account (in total), every extra attempt is bought one at a time. */
export const ENGLISH_TEST_PRICE = 99;
/** How long an employer's test link stays valid. */
export const ASSESSMENT_DAYS = 14;
/** Abuse guard: tests one organization can send in a rolling 24 hours. */
export const ORG_DAILY_TEST_CAP = 200;
