import "server-only";
import type { CallAnswers, CallItems, CallLang } from "./call-shared";

export * from "./call-shared";

// Customer call test: the scenario bank, how a test is built, and what the candidate may see.
// The customer's hidden facts (what really happened, what settles them) stay on the server: the candidate's
// page only gets the agent brief and the customer's opening line.

export type Scenario = {
  id: string;
  title: string; // shown to the recruiter, e.g. "Wrong charge on a mobile bill"
  kind: "support" | "sales";
  difficulty: "calm" | "upset" | "angry";
  company: string; // a made-up company name
  /** What the agent (candidate) is told before the call: their role, the policy, what they can offer. */
  brief: string[];
  /** Hidden from the candidate: who the customer is and how they behave. */
  persona: string;
  /** Hidden: what a good agent does, used when scoring. */
  goodHandling: string;
  opening: Record<CallLang, string>;
};

export const SCENARIOS: Scenario[] = [
  {
    id: "telecom-bill",
    title: "Extra charge on a mobile bill",
    kind: "support",
    difficulty: "angry",
    company: "SkyTel Mobile",
    brief: [
      "You are a customer care executive at SkyTel Mobile.",
      "Policy: a wrong charge can be reversed after checking the account. The credit shows on the next bill.",
      "You can verify the customer with their registered mobile number.",
      "You can offer: reversal of a wrong charge, and a callback within 24 hours if needed.",
    ],
    persona:
      "Rakesh Verma, postpaid customer for 6 years. His bill this month has an extra charge of Rs. 599 for an international roaming pack he never activated (he has not travelled). He is angry because this happened once before. He wants the charge removed and an assurance it won't happen again. He calms down if the agent apologises sincerely, verifies him, and clearly confirms the reversal and when it will show. He gets angrier if the agent is robotic, blames him, or promises nothing. If asked, his registered number is 98200 45172.",
    goodHandling:
      "Greets and introduces self, lets him vent, apologises, verifies the number, confirms the Rs. 599 roaming charge, explains the reversal and that the credit shows on the next bill, offers to block roaming packs, summarises and closes politely.",
    opening: {
      english: "Hello? Finally! I've been waiting fifteen minutes. My bill has some five hundred ninety nine rupee charge that I never asked for. This is the second time this has happened!",
      hinglish: "Hello? Finally! Pandrah minute se wait kar raha hoon. Mere bill mein five hundred ninety nine rupees ka charge aaya hai jo maine kabhi liya hi nahi. Yeh doosri baar ho raha hai!",
    },
  },
  {
    id: "ecom-wrong-item",
    title: "Wrong item delivered",
    kind: "support",
    difficulty: "upset",
    company: "ShopKart",
    brief: [
      "You are a customer support executive at ShopKart, an online store.",
      "Policy: a wrong item can be returned free within 10 days. Pickup is arranged in 1 to 2 days, and the right item ships once the pickup is done, or a full refund is given if the customer prefers.",
      "Verify the customer with the order number.",
    ],
    persona:
      "Sneha Kulkarni ordered a black office bag (order number SK 448120) as a gift for her brother's birthday this Saturday. She received a brown wallet instead. She is upset and worried about the birthday. She wants to know if the right bag can reach before Saturday. If the agent says it cannot be guaranteed, she accepts a refund and pickup if the agent is honest and polite. She is annoyed by vague answers or false promises.",
    goodHandling:
      "Greets, listens, apologises, takes the order number, confirms the wrong item, explains free pickup and the options (replacement or refund) honestly without promising Saturday delivery, confirms her choice and timelines, closes politely.",
    opening: {
      english: "Hi, I ordered a black office bag as a gift and you people have sent me a brown wallet! The birthday is this Saturday. What am I supposed to do now?",
      hinglish: "Hi, maine gift ke liye black office bag order kiya tha aur aapne brown wallet bhej diya! Birthday is Saturday ko hai. Ab main kya karoon?",
    },
  },
  {
    id: "broadband-down",
    title: "Home internet not working",
    kind: "support",
    difficulty: "upset",
    company: "FiberNet Broadband",
    brief: [
      "You are a technical support executive at FiberNet Broadband.",
      "First steps: ask if the router lights are on, ask the customer to restart the router (switch off for 30 seconds), and check for a known outage in their area.",
      "There is a known outage in Andheri East today, expected to be fixed by 6 pm. If it is not an outage, you can book a technician visit for the next day.",
    ],
    persona:
      "Imran Shaikh works from home in Andheri East, Mumbai. His internet has been down since morning and he has an important video call at 4 pm. The router's internet light is red. Restarting does not help. He is stressed but polite if treated well. The real cause is the area outage. He appreciates a clear time estimate and a suggestion like using mobile hotspot for the 4 pm call. He gets irritated if made to repeat things or kept on hold without explanation.",
    goodHandling:
      "Greets, asks for the location and router lights, guides a restart, checks and explains the Andheri East outage with the 6 pm estimate, shows empathy about the 4 pm call, suggests a practical workaround, offers a follow-up, closes politely.",
    opening: {
      english: "Hello, my internet is not working since morning. I work from home and I have a very important call at four o'clock. Please help me quickly.",
      hinglish: "Hello, mera internet subah se nahi chal raha. Main work from home karta hoon aur char baje ek bahut important call hai. Please jaldi help kijiye.",
    },
  },
  {
    id: "food-refund",
    title: "Refund not received for a cancelled order",
    kind: "support",
    difficulty: "angry",
    company: "QuickBite",
    brief: [
      "You are a customer support executive at QuickBite, a food delivery app.",
      "Policy: refunds for cancelled orders go back to the original payment method in 5 to 7 working days. UPI refunds usually arrive in 2 to 3 working days.",
      "If the refund is past the time, you can raise an urgent request with the payments team. They reply within 48 hours.",
      "Never ask a customer for an OTP, PIN or full card number.",
    ],
    persona:
      "Pooja Nair's order of Rs. 840 was cancelled by the restaurant 9 days ago. She paid by UPI. The refund has not reached her bank. She has already called twice and got different answers. She is angry and says she will post about it on social media. She calms down if the agent apologises, takes ownership, confirms the delay is beyond the normal time, raises an urgent request, and gives a clear timeline and a reference. She gets angrier at scripted lines or if asked to wait more with no action.",
    goodHandling:
      "Greets, lets her speak, apologises and acknowledges the earlier calls, confirms the order and amount, explains that the UPI refund is overdue, raises an urgent request, gives the 48-hour timeline and a reference, never asks for OTP or PIN, closes politely.",
    opening: {
      english: "This is my third call! My order was cancelled nine days ago and I still haven't got my eight hundred forty rupees back. Every time you people tell me something different!",
      hinglish: "Yeh meri teesri call hai! Nau din pehle mera order cancel hua tha aur abhi tak mere eight hundred forty rupees wapas nahi aaye. Har baar aap log kuch alag bolte ho!",
    },
  },
  {
    id: "insurance-renewal",
    title: "Health policy renewal question",
    kind: "support",
    difficulty: "calm",
    company: "SecureLife Health Insurance",
    brief: [
      "You are a customer service executive at SecureLife Health Insurance.",
      "The policy can be renewed online, through the app, or by a link sent on SMS. There is a 30-day grace period after the due date, but claims during the grace period are not covered.",
      "You can send the renewal link on the registered mobile number.",
    ],
    persona:
      "Mr. Joseph D'Souza, 58, is calm but not comfortable with apps. His family health policy is due for renewal on the 20th of this month. He wants to know how to renew, whether he can pay a few days late, and whether he will stay covered. He needs simple, patient explanations and appreciates being asked if he understood. He gets confused by jargon or fast talking.",
    goodHandling:
      "Greets, verifies, explains renewal options simply, clearly explains the grace period and that claims in the grace period are not covered (so renewing on time is safer), offers to send the SMS link, checks understanding, closes warmly.",
    opening: {
      english: "Good afternoon. My family health policy is coming up for renewal on the twentieth. I am not very good with these apps. Can you tell me how to renew it, and what happens if I pay a few days late?",
      hinglish: "Good afternoon. Meri family health policy ka renewal bees tareekh ko hai. Mujhe yeh apps zyada samajh nahi aate. Aap bata sakte hain renew kaise karoon, aur agar do-chaar din late pay kiya toh kya hoga?",
    },
  },
  {
    id: "data-plan-sale",
    title: "Selling a better data plan",
    kind: "sales",
    difficulty: "calm",
    company: "SkyTel Mobile",
    brief: [
      "You are a customer care executive at SkyTel Mobile. The customer is calling about their balance.",
      "Their current plan: Rs. 299 a month, 1.5 GB a day. They have run out of data early 4 times this month and bought top-ups of Rs. 49 each time.",
      "You can offer: the Rs. 399 plan with 2.5 GB a day and a free video app subscription. The switch happens on the next recharge.",
      "Answer the customer's question first, then offer the plan only if it helps them. Don't push if they say no twice.",
    ],
    persona:
      "Arjun Mehta, a college student, calls to ask why his data keeps running out. He watches a lot of videos. He is careful with money. He is open to the Rs. 399 plan only if the agent explains that he is already paying Rs. 299 plus about Rs. 196 in top-ups, so the new plan saves money. He says no to pushy or vague selling.",
    goodHandling:
      "Greets, answers the balance question, asks about usage, explains the cost of top-ups, presents the Rs. 399 plan as a saving with its benefits, handles his doubt honestly, confirms whether he wants it, closes politely.",
    opening: {
      english: "Hi, my data keeps finishing before the day ends. I have already recharged extra many times this month. Why is this happening?",
      hinglish: "Hi, mera data din khatam hone se pehle hi khatam ho jaata hai. Is mahine maine kai baar extra recharge kiya hai. Aisa kyun ho raha hai?",
    },
  },
];

/** Total time allowed for the whole test, from when it starts. */
export const CALL_MINUTES = 25;
/** Most times the candidate can speak in one call. */
export const CALL_MAX_TURNS = 6;
/** Longest single spoken answer kept, in characters. */
export const CALL_TURN_MAX_CHARS = 1200;

const byId = new Map(SCENARIOS.map((s) => [s.id, s]));
export const scenarioById = (id: string) => byId.get(id);

/** Two calls: one with an upset or angry customer, then one of the others. */
export function buildCallItems(lang: CallLang): CallItems {
  const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
  const hard = shuffle(SCENARIOS.filter((s) => s.difficulty !== "calm"));
  const first = hard[0];
  const second = shuffle(SCENARIOS.filter((s) => s.id !== first.id && s.company !== first.company))[0];
  return { lang: lang === "hinglish" ? "hinglish" : "english", scenarios: [first.id, second.id] };
}

/** What the candidate's page may see: the agent brief and the opening line, never the hidden persona. */
export function publicCall(items: CallItems) {
  return items.scenarios
    .map((id) => byId.get(id))
    .filter((s): s is Scenario => Boolean(s))
    .map((s) => ({ id: s.id, company: s.company, kind: s.kind, brief: s.brief, opening: s.opening[items.lang] || s.opening.english }));
}

export function readAnswers(raw: unknown): CallAnswers {
  return raw && typeof raw === "object" ? (raw as CallAnswers) : {};
}
