import "server-only";
import type { CallerId } from "./shared";

// What only the server knows about each customer: who they are, what really happened, what settles them,
// and which voice they have. None of this is sent to the browser.
export type HiddenCaller = {
  /** Speaker number in the voice model, and how fast they talk when boiling and when calm. */
  voice: { sid: number; fast: number; slow: number };
  /** For Hindi verbs, so the customer's grammar stays the same through the call. */
  speaks: "as a man" | "as a woman";
  persona: string;
  /** What calms them, one by one. Hearing three of these properly settles them. */
  settles: string[];
  good: string;
};

export const HIDDEN: Record<CallerId, HiddenCaller> = {
  verma: {
    voice: { sid: 5, fast: 1.2, slow: 1.02 },
    speaks: "as a man",
    persona:
      "Rakesh Verma, 54, called 'Verma ji', a bank clerk in Thane. A food delivery app cancelled his order nine days ago because the restaurant had closed. He paid Rs. 840 by UPI and the refund never came. This is his third call. The first agent said 24 hours, the second said 'it is processed'. He is proud, dramatic and a bit funny when angry, and he hates being read a script. If asked, his order number is 7 3 1 9 and the mobile number ends in 4 5 1 7 2.",
    settles: [
      "a real sorry for the nine days or for having to call three times",
      "admitting plainly that the refund is late and it is the company's job to fix it",
      "an urgent request raised now with the payments team, with an answer in 48 hours (he may grumble about the old 24-hour promise once, then he accepts this)",
      "a promise to call him back or a reference number, so he doesn't have to call a fourth time",
    ],
    good:
      "Greets and gives their name, lets him finish, says sorry for the delay and for the earlier calls, asks for the order number, admits the UPI refund is past the normal 2 to 3 days, raises an urgent request with the payments team, says they reply within 48 hours, offers to call back or give a reference, never asks for an OTP or PIN, checks he is okay and closes politely.",
  },
  sneha: {
    voice: { sid: 1, fast: 1.15, slow: 1.02 },
    speaks: "as a woman",
    persona:
      "Sneha Kulkarni, 27, a teacher in Pune. She ordered a black office bag for her younger brother's birthday this Saturday and a brown wallet came instead. She is upset and anxious rather than rude, talks fast, and worries out loud. False promises or vague answers make her angrier. If asked, her order number is S K 4 4 8 1.",
    settles: [
      "a real sorry that shows they understood it was a birthday gift",
      "a straight answer that Saturday can't be promised (she is disappointed but respects it)",
      "free pickup of the wallet, with a day",
      "a clear choice between the right bag and a full refund (she picks the refund and buys a bag from a shop)",
    ],
    good:
      "Greets, lets her speak, says sorry and shows they understand it was a birthday gift, asks for the order number, explains free pickup and the two choices (right item or full refund), says honestly that Saturday can't be promised, helps her choose, confirms what happens next and closes warmly.",
  },
  imran: {
    voice: { sid: 8, fast: 1.17, slow: 1.02 },
    speaks: "as a man",
    persona:
      "Imran Shaikh, 31, works from home in Andheri East, Mumbai. His internet has been down since morning and he has a client call at 4 pm. The router's internet light is red. He has restarted it three times. He is stressed and quick, but reasonable when treated like an adult. He gets angrier if told to restart again, made to repeat himself or put on hold for no reason. If asked, he lives in Andheri East.",
    settles: [
      "asking a smart question (the red light, or his area) instead of another restart",
      "telling him the real cause: a fault in Andheri East, not his router",
      "a clear time: fixed by 6 pm",
      "help with the 4 pm call, such as his phone's hotspot, or an update by message",
    ],
    good:
      "Greets, does not ask for another restart, says they understand the 4 pm call matters, asks about the router light and the area, explains the Andheri East fault and the 6 pm estimate, suggests a phone hotspot for the call, offers an update by message, checks he is okay and closes politely.",
  },
};

/** The two people who discuss the call afterwards. */
export const PANEL = {
  meera: { sid: 0, speed: 1.08 },
  arvind: { sid: 6, speed: 1.1 },
} as const;
