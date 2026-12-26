import { access, readyToTurnOn } from "./billing.ts";
import type { Clinic } from "./types.ts";
/** How a clinic's state reads to people, with the shutter's height to match. */
export function stateOf(c: Clinic, now: number): { label: string; tone: "on" | "wait" | "off"; up: number } {
  const a = access(c, now);
  if (c.status === "declined") return { label: "Declined", tone: "off", up: 0.06 };
  if (a.why === "held") return { label: "Switched off by Proveo", tone: "off", up: 0.06 };
  if (a.why === "paused") return { label: "Paused", tone: "off", up: 0.06 };
  if (a.open) return { label: { trial: "Open, free days", paid: "Open", waiting: "Open, payment due", grace: "Open, payment failed", ending: "Open until the paid days end" }[a.why as "trial"], tone: a.why === "grace" || a.why === "ending" ? "wait" : "on", up: 1 };
  if (readyToTurnOn(c) && c.status === "approved") return { label: "Approved, ready to turn on", tone: "wait", up: 0.8 };
  return { label: { building: "Being built", review: "Waiting for approval", changes: "Needs a change", approved: "Approved", declined: "Declined" }[c.status], tone: "wait", up: { building: 0.35, review: 0.62, changes: 0.45, approved: 1, declined: 0.06 }[c.status] };
}
