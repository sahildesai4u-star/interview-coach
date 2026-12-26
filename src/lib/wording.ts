import "server-only";
import { siteSettings } from "@/lib/site-settings";

// Every piece of wording the owner can change from the admin. A word in {curly brackets} is filled in when it is sent.
export const WORDING = {
  "reminder1.subject": { group: "Reminder, one day after the interview", label: "Subject", text: "Your interview feedback is ready", fill: [] },
  "reminder1.body": { group: "Reminder, one day after the interview", label: "Message", text: "You finished your practice interview{role} on Proveo. Your full feedback report is ready: what you did well, what to improve, and a review of each answer.\n\nOpen it whenever you like:", fill: ["role"], long: true },
  "reminder2.subject": { group: "Reminder, three days after", label: "Subject", text: "Your interview feedback is still waiting", fill: [] },
  "reminder2.body": { group: "Reminder, three days after", label: "Message", text: "A quick reminder that your feedback report{role} is still waiting for you. It takes a few minutes to read and shows exactly what to work on before your next real interview.\n\nYou can open it here:", fill: ["role"], long: true },
  "ticket.received": { group: "Help tickets", label: "When someone writes to us", text: "Thanks for writing to Proveo. We've opened ticket #{ticket} and will reply soon.", fill: ["ticket"], long: true },
  "ticket.reply": { group: "Help tickets", label: "Line above your reply", text: "We've replied to your ticket #{ticket}:", fill: ["ticket"] },
  "site.maintenance": { group: "On the site", label: "Heading while the site is paused", text: "Back in a little while", fill: [] },
  "site.support": { group: "On the site", label: "Line on the Help page", text: "Tell us what went wrong and we'll sort it out. We usually reply within a day.", fill: [] },
} as const;
export type WordingKey = keyof typeof WORDING;

export async function words(key: WordingKey, fill: Record<string, string> = {}) {
  const own = (await siteSettings()).wording[key]?.trim();
  return (own || WORDING[key].text).replace(/\{(\w+)\}/g, (all, k: string) => fill[k] ?? all);
}
