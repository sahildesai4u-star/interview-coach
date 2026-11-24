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
export const ORG_MIN_QUESTIONS = 3;
export const ORG_MAX_QUESTIONS = 10;
export const ORG_DEFAULT_QUESTIONS = 6;
export const ORG_DEFAULT_THRESHOLD = 70;
