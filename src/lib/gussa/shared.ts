// The Gussa Test ("gussa" = anger): an angry customer rings, the visitor calms them down, and two interviewers
// discuss the call afterwards. Values and types the browser may see. The customers' hidden facts are in callers.ts.

export type GussaLang = "hinglish" | "english";
export type CallerId = "verma" | "sneha" | "imran";

/** One spoken sentence. `say` is what the voice reads (Hindi in Devanagari so it sounds right), `show` is what people read. */
export type Seg = { say: string; show: string };
export type Turn = { who: "them" | "you"; text: string; typed?: true; temper: number };

export type SkillKey = "opening" | "empathy" | "solving" | "clarity" | "control";
export type Skills = Record<SkillKey, number>;
export const SKILLS: { key: SkillKey; label: string; hint: string }[] = [
  { key: "empathy", label: "Empathy", hint: "Listening, saying sorry, noticing how they feel" },
  { key: "solving", label: "Solving it", hint: "Right information and a real next step" },
  { key: "clarity", label: "Clarity", hint: "Short, clear sentences" },
  { key: "opening", label: "Opening", hint: "Greeting and saying who you are" },
  { key: "control", label: "Call control", hint: "Steering, confirming, closing politely" },
];

export type Mark = { turn: number; quote: string; kind: "good" | "fix"; note: string };
export type Panelist = "meera" | "arvind";
export type TalkLine = { who: Panelist; mark: number; seg: Seg };
export type Ending = "settled" | "hungup" | "you" | "turns" | "care";

export type GussaResult = {
  score: number;
  band: string;
  skills: Skills;
  start: number;
  final: number;
  replies: number;
  verdict: string;
  fix: string;
  /** Their own weakest line, and how it could have gone. */
  better: { said: string; try: string } | null;
  code: string;
};

export type PublicCaller = {
  id: CallerId;
  name: string;
  /** One line on the ringing card. */
  reason: string;
  /** Handwritten beside the card. */
  waited: string;
  mood: string;
  company: string;
  start: number;
  /** What the visitor may offer, in their language, shown as a sticky note. */
  desk: Record<GussaLang, string[]>;
  opening: Record<GussaLang, string[]>;
};

export const CALLERS: Record<CallerId, PublicCaller> = {
  verma: {
    id: "verma",
    name: "Verma ji",
    reason: "His ₹840 refund is stuck. Day nine.",
    waited: "on hold for 15 minutes",
    mood: "Furious",
    company: "a food delivery app",
    start: 93,
    desk: {
      english: ["You're on the support desk of a food delivery app.", "UPI refunds take 2 to 3 days. His is late.", "You can raise it as urgent: the payments team replies in 48 hours.", "You can offer to call him back.", "Never ask for an OTP or PIN."],
      hinglish: ["Aap food delivery app ke support desk par ho.", "UPI refund 2 se 3 din mein aata hai. Inka late hai.", "Aap urgent request daal sakte ho: payments team 48 ghante mein reply karti hai.", "Callback offer kar sakte ho.", "OTP ya PIN kabhi mat maango."],
    },
    opening: {
      english: ["Hello? Finally! Fifteen minutes I've been holding.", "This is my third call! You cancelled my order nine days ago, and my eight hundred and forty rupees are still not back.", "Every time, someone tells me a new story. What is going on?"],
      hinglish: ["Hello? Finally! Pandrah minute se hold par hoon.", "Yeh meri teesri call hai! Nau din pehle order cancel hua, aur mere aath sau chaalis rupaye abhi tak wapas nahi aaye.", "Har baar koi nayi kahani suna dete ho. Chal kya raha hai?"],
    },
  },
  sneha: {
    id: "sneha",
    name: "Sneha",
    reason: "Wrong birthday gift. Party on Saturday.",
    waited: "the birthday is in three days",
    mood: "Upset",
    company: "an online store",
    start: 82,
    desk: {
      english: ["You're on the support desk of an online store.", "Wrong item: free pickup in 1 to 2 days, then the right one ships. Or a full refund.", "You can't promise it will reach by Saturday.", "Ask for the order number."],
      hinglish: ["Aap online store ke support desk par ho.", "Galat item: free pickup 1 se 2 din mein, phir sahi wala ship hota hai. Ya poora refund.", "Saturday tak pahunchne ka promise nahi kar sakte.", "Order number maango."],
    },
    opening: {
      english: ["Hi, listen. I ordered a black office bag for my brother's birthday, and you people have sent me a brown wallet!", "A wallet! The party is this Saturday.", "What am I supposed to give him now?"],
      hinglish: ["Hi, suniye. Maine apne bhai ke birthday ke liye black office bag order kiya tha, aur aap logon ne brown wallet bhej diya!", "Wallet! Party isi Saturday ko hai.", "Ab main usko kya doon?"],
    },
  },
  imran: {
    id: "imran",
    name: "Imran",
    reason: "Internet down. Client call at 4 pm.",
    waited: "this is his second call today",
    mood: "Stressed",
    company: "a broadband company",
    start: 76,
    desk: {
      english: ["You're on the support desk of a broadband company.", "First ask: is the internet light on the router red?", "There's a known fault in Andheri East today, fixed by 6 pm.", "You can send him an update by message.", "Not in that area? Book a technician for tomorrow."],
      hinglish: ["Aap broadband company ke support desk par ho.", "Pehle poochho: router par internet wali light red hai kya?", "Aaj Andheri East mein fault hai, 6 baje tak theek hoga.", "Message par update bhej sakte ho.", "Kisi aur area mein ho? Kal ka technician book karo."],
    },
    opening: {
      english: ["Hello, my internet has been dead since morning, and I have a client call at four o'clock.", "I already restarted that router three times. Three times!", "Please don't tell me to restart it again."],
      hinglish: ["Hello, subah se mera internet band pada hai, aur chaar baje client ke saath call hai.", "Router teen baar restart kar chuka hoon. Teen baar!", "Please, phir se restart karne ko mat boliyega."],
    },
  },
};
/** Everyone's anger has its own handwriting. */
export const SEEDS: Record<CallerId, number> = { verma: 2, sneha: 5, imran: 9 };
export const CALLER_IDS = Object.keys(CALLERS) as CallerId[];
export const isCaller = (x: unknown): x is CallerId => typeof x === "string" && x in CALLERS;
export const isLang = (x: unknown): x is GussaLang => x === "hinglish" || x === "english";

/** Most times the visitor can speak in one call. */
export const MAX_REPLIES = 6;
/** Longest single reply kept, in characters. */
export const MAX_REPLY_CHARS = 700;

export function moodWord(t: number) {
  return t >= 85 ? "Boiling" : t >= 65 ? "Angry" : t >= 45 ? "Irritated" : t >= 25 ? "Listening" : "Calm";
}

export function gussaBand(score: number) {
  return score >= 85 ? "Ready for the floor" : score >= 70 ? "Nearly ready" : score >= 50 ? "Getting there" : "Needs practice";
}

/** What the browser receives while a call runs, one JSON object per line. `audio` is 8-bit mu-law, base64. */
export type GussaEvent =
  | { k: "mood"; temper: number; why: string }
  | { k: "seg"; seg: Seg; audio?: string; rate?: number }
  | { k: "end"; token: string; ended: Ending | null; heard?: string; left: number }
  | { k: "marks"; marks: Mark[]; turns: Turn[] }
  | { k: "talk"; line: TalkLine; audio?: string; rate?: number }
  | { k: "result"; result: GussaResult }
  | { k: "error"; message: string };

/** What the agent's last reply was, for the customer. The number may only move the way the kind allows. */
export type ReplyKind = "helped" | "polite" | "empty" | "wrong";
