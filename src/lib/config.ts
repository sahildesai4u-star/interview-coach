export const APP_NAME = "Interviewly";
// Public contact email. Leave unset to point people to the Help page instead.
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "";
export const BUSINESS_NAME = process.env.NEXT_PUBLIC_BUSINESS_NAME || "Interviewly";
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
    priceInr: 49,
    blurb: "Speak your answers out loud, like a phone round.",
    available: true,
    features: ["Everything in Chat", "Pace (words per minute)", "Pauses & hesitation", "Filler words (um, basically…)", "Tone & energy", "7-day prep plan"],
  },
  video: {
    label: "Video interview",
    priceInr: 99,
    blurb: "Full mock interview on camera, like a video panel.",
    available: true,
    features: ["Everything in Audio", "Eye contact", "Posture", "Hand gestures & fidgeting", "Facial expression & composure", "7-day prep plan"],
  },
};

/** Packs: prepaid interviews. Credits are used automatically when starting that interview type. */
export const PACKS = {
  pack_audio5: { label: "5 Audio interviews", mode: "audio" as const, count: 5, priceInr: 199, saveInr: 46 },
  pack_video5: { label: "5 Video interviews", mode: "video" as const, count: 5, priceInr: 399, saveInr: 96 },
};
export type PackId = keyof typeof PACKS;

export const EXPERIENCE_LEVELS = [
  { value: "fresher", label: "Fresher (0–1 yr)" },
  { value: "1-3", label: "1–3 years" },
  { value: "3-6", label: "3–6 years" },
  { value: "6-10", label: "6–10 years" },
  { value: "10+", label: "10+ years" },
];

export const CV_BUILD_PRICE = 25;
export const QUESTIONS_PER_INTERVIEW = 6;
export const MAX_CV_BYTES = 5 * 1024 * 1024;
export const MAX_CV_UPLOADS_30D = 5;
export const MAX_ANSWER_SECONDS = 180;

// ---------- For Employers (recruiter side) ----------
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

/** Employer plans. Commercials are shown only to signed-in employers and admins, never on public pages. */
export const ORG_PLANS = {
  trial: { label: "Trial", priceInr: 0, period: "30 days", interviews: 10, screens: 100, overInterview: 0, overScreen: 0, selfServe: true },
  starter: { label: "Starter", priceInr: 4999, period: "month", interviews: 100, screens: 1000, overInterview: 40, overScreen: 2, selfServe: true },
  growth: { label: "Growth", priceInr: 11999, period: "month", interviews: 300, screens: 3000, overInterview: 40, overScreen: 2, selfServe: true },
  payg: { label: "Pay as you go", priceInr: 2499, period: "one-off", interviews: 50, screens: 500, overInterview: 40, overScreen: 2, selfServe: true },
  founding: { label: "Founding partner", priceInr: 5999, period: "month", interviews: 100, screens: 1000, overInterview: 30, overScreen: 2, selfServe: false },
  enterprise: { label: "Enterprise", priceInr: 0, period: "custom", interviews: 0, screens: 0, overInterview: 0, overScreen: 0, selfServe: false },
} as const;
export type OrgPlan = keyof typeof ORG_PLANS;

/** Feature switches an admin can turn off without a deploy (stored in app_settings as "switches"). */
export const FEATURE_SWITCHES = {
  audio_interviews: { label: "Audio interviews", hint: "Candidates can start paid audio interviews." },
  video_interviews: { label: "Video interviews", hint: "Candidates can start paid video interviews." },
  cv_rewrite: { label: "CV rewrite (₹)", hint: "The paid ATS-friendly CV rewrite in CV Studio." },
  employer_requests: { label: "Employer access requests", hint: "The public Request access form for employers." },
  employer_screening: { label: "Employer CV screening", hint: "Employers can upload and screen CVs." },
  employer_invites: { label: "Employer interview invites", hint: "Employers can invite candidates to AI interviews." },
} as const;
export type SwitchId = keyof typeof FEATURE_SWITCHES;
