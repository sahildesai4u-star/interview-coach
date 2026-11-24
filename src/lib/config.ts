export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Interview Coach";

export type InterviewMode = "text" | "audio" | "video";

export const MODES: Record<
  InterviewMode,
  { label: string; priceInr: number; blurb: string; available: boolean }
> = {
  text: {
    label: "Chat interview",
    priceInr: 0,
    blurb: "Type your answers. Free practice with full feedback.",
    available: true,
  },
  audio: {
    label: "Audio interview",
    priceInr: 49,
    blurb: "Speak your answers. Feedback on pauses, pace, filler words, tone and content.",
    available: false,
  },
  video: {
    label: "Video interview",
    priceInr: 99,
    blurb: "Full mock interview on camera. Adds posture, eye contact, gestures and composure.",
    available: false,
  },
};

export const EXPERIENCE_LEVELS = [
  { value: "fresher", label: "Fresher (0–1 yr)" },
  { value: "1-3", label: "1–3 years" },
  { value: "3-6", label: "3–6 years" },
  { value: "6-10", label: "6–10 years" },
  { value: "10+", label: "10+ years" },
];

export const QUESTIONS_PER_INTERVIEW = 6;
export const MAX_CV_BYTES = 5 * 1024 * 1024;
