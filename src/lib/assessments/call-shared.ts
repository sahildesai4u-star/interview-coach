// Customer call test: values and types the candidate's page may use. Nothing secret lives here
// (the customers' hidden facts are in call-scenarios.ts, which only the server loads).

export type CallLang = "english" | "hinglish";

export const SHIFT_OPTIONS = {
  night: ["Yes", "Sometimes", "No"],
  rotational: ["Yes", "No"],
  joining: ["Immediately", "Within 15 days", "Within 30 days", "More than 30 days"],
} as const;
export const LANGUAGE_OPTIONS = ["English", "Hindi", "Marathi", "Gujarati", "Bengali", "Tamil", "Telugu", "Kannada", "Malayalam", "Punjabi", "Odia"] as const;

export type CallItems = { lang: CallLang; scenarios: string[] };

export type Availability = {
  night: string;
  rotational: string;
  joining: string;
  location: string;
  pay: number | null; // expected monthly take-home in rupees
  languages: string[];
};

export type CallTurn = { who: "customer" | "agent"; text: string; typed?: boolean };
export type CallLog = { scenario: string; turns: CallTurn[]; ended: "customer" | "agent" | "turns" | null };
export type CallAnswers = { availability?: Availability; calls?: CallLog[] };


export type CallSkills = { opening: number; empathy: number; problem_solving: number; clarity: number; call_control: number };

export type CallResult = {
  kind: "call";
  overall: number;
  band: string;
  /** A suggestion for the recruiter, never a decision. */
  verdict: "Ready for live calls" | "Ready with training" | "Not ready yet";
  lang: "english" | "hinglish";
  skills: CallSkills;
  calls: { scenario: string; title: string; score: number; skills: CallSkills; summary: string; evidence: string; agent_turns: number; typed_turns: number; transcript: { who: "customer" | "agent"; text: string; typed?: boolean }[] }[];
  strengths: string[];
  improve: string[];
  availability: Availability | null;
  flagged?: string;
  note: string;
};

