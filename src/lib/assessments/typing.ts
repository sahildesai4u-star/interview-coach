// Typing test: passages, how a test is built, and how it is scored. Scoring runs on the server only
// (the submit route), using the server's own clock, so the browser can't claim extra time.

export const TYPING_MINUTES = [1, 3, 5] as const;
export type TypingMinutes = (typeof TYPING_MINUTES)[number];
export type TypingItems = { minutes: TypingMinutes; text: string };

// Original workplace passages: plain English with some numbers and punctuation, like real office and BPO work.
const PASSAGES = [
  "Thank you for calling our customer care team. My name is Priya and I will be happy to help you today. Before we begin, may I please have your registered mobile number and the order number shown on your invoice? I can see that your order was placed on 14 March and dispatched the next morning.",
  "Please note that all refund requests must be raised within 30 days of delivery. Once the returned item reaches our warehouse, it is checked by the quality team, and the amount is credited to the original payment method within 5 to 7 working days. You will receive an email and a text message at each step.",
  "The monthly sales review is scheduled for Friday at 3:30 pm in the second floor meeting room. Team leaders are requested to share their updated reports by Thursday evening. The report should include the number of calls handled, the average handling time, customer satisfaction scores and any escalations that are still open.",
  "Our new attendance policy comes into effect from the first of next month. Every employee must mark their attendance using the mobile app before the start of the shift. If you are running late, inform your supervisor at least one hour in advance. Leave requests should be submitted through the portal at least three days before the planned date.",
  "Data accuracy is the most important part of this role. Each record must be checked against the source document before it is saved. Names should be entered exactly as they appear on the identity proof, and dates must follow the day, month and year format. If any field is unclear, mark the record for review instead of guessing.",
  "Dear Mr. Sharma, thank you for your patience while we looked into your complaint. We have confirmed that the extra charge of Rs. 450 on your last bill was applied by mistake. The amount has been reversed today and will appear as a credit on your next statement. We apologise for the trouble this has caused you.",
  "Good communication means listening carefully before you reply. When a customer is upset, let them finish speaking, repeat the main problem back to them in your own words, and explain clearly what you will do next. Always give a realistic time frame, and if you promise to call back, make sure that you do so on time.",
  "The warehouse received 1,250 cartons this week, which is 18 percent more than last week. Stock levels for the top ten products are healthy, but three items are below the reorder level and must be restocked before the festival season begins. Please update the inventory sheet by the end of the day so that purchase orders can be raised.",
  "To reset your password, open the login page and select the option that says forgot password. Enter the email address linked to your account and follow the link that we send you. The link is valid for 30 minutes. For your safety, never share your password or one-time code with anyone, including people who claim to work for us.",
  "Every new joiner completes a two week training programme before taking live calls. The first week covers products, systems and company policies. The second week is spent listening to real calls, practising with a trainer and finally handling simple calls with a buddy. At the end, each trainee takes a short assessment to confirm they are ready.",
  "Please find attached the invoice for the services provided in the month of October. The total amount payable is Rs. 86,400, including taxes, and the due date is 15 November. Payment can be made by bank transfer to the account mentioned on the invoice. Kindly share the transaction reference once the payment has been made.",
  "Working from home requires a quiet space, a stable internet connection and a fixed daily routine. Start and finish your shift at the same time each day, take short breaks away from the screen, and keep your camera on during team meetings. If your connection drops, inform your team leader at once through the chat group.",
];

/** Builds a test: enough text that even a very fast typist can't reach the end in the time. */
export function buildTypingItems(minutes: number): TypingItems {
  const m = (TYPING_MINUTES as readonly number[]).includes(minutes) ? (minutes as TypingMinutes) : 1;
  const order = [...PASSAGES].sort(() => Math.random() - 0.5);
  const needWords = m * 140;
  const parts: string[] = [];
  let words = 0;
  for (let i = 0; words < needWords; i++) {
    const p = order[i % order.length];
    parts.push(p);
    words += p.split(" ").length;
  }
  return { minutes: m, text: parts.join(" ") };
}

export type TypingResult = {
  kind: "typing";
  overall: number; // 0-100 score stored for sorting: net words per minute, capped at 100
  band: string;
  net_wpm: number;
  gross_wpm: number;
  accuracy: number;
  minutes: number;
  seconds_used: number;
  words_typed: number;
  words_correct: number;
  flagged?: string;
};

export function typingBand(netWpm: number) {
  if (netWpm >= 60) return "Excellent";
  if (netWpm >= 40) return "Good";
  if (netWpm >= 25) return "Average";
  return "Beginner";
}

/**
 * Scores what was typed against the passage, word by word in order. Net speed counts only correctly typed words
 * (5 characters = 1 word, the usual standard); accuracy is the share of typed words that are correct.
 * `secondsUsed` must come from the server's clock (time since the test started, capped at the test length).
 */
export function scoreTyping(items: TypingItems, typedRaw: string, secondsUsed: number): TypingResult {
  const ref = items.text.split(/\s+/).filter(Boolean);
  const typed = String(typedRaw || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).slice(0, ref.length + 50);
  let correctChars = 0;
  let typedChars = 0;
  let wordsCorrect = 0;
  // Align word by word, forgiving one skipped or one extra word so a single slip doesn't mark everything after it wrong.
  let j = 0;
  typed.forEach((w, i) => {
    typedChars += w.length + 1;
    if (j >= ref.length) return;
    if (w === ref[j]) {
      wordsCorrect += 1;
      correctChars += w.length + 1;
      j += 1;
    } else if (w === ref[j + 1]) {
      // skipped one word of the passage: that word is missed, this one counts
      wordsCorrect += 1;
      correctChars += w.length + 1;
      j += 2;
    } else if (typed[i + 1] !== undefined && typed[i + 1] === ref[j]) {
      // an extra word was typed: it's an error, and the passage position stays
    } else {
      j += 1; // a mistyped word
    }
  });
  const seconds = Math.max(15, Math.min(items.minutes * 60, secondsUsed));
  const mins = seconds / 60;
  const gross = Math.round(typedChars / 5 / mins);
  const net = Math.round(correctChars / 5 / mins);
  const accuracy = typed.length ? Math.round((wordsCorrect / typed.length) * 100) : 0;
  const result: TypingResult = {
    kind: "typing",
    overall: Math.min(100, net),
    band: typingBand(net),
    net_wpm: net,
    gross_wpm: gross,
    accuracy,
    minutes: items.minutes,
    seconds_used: Math.round(seconds),
    words_typed: typed.length,
    words_correct: wordsCorrect,
  };
  // Faster than any human typist: almost certainly pasted or scripted.
  if (gross > 160) result.flagged = "Unusually fast for a human typist: please re-test under supervision.";
  return result;
}
