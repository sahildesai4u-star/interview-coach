import { PACKS } from "@/lib/config";
import { inr } from "@/lib/admin/ist";
import { PURPOSE } from "@/lib/admin/refund";
import { Act } from "./act";
import { Pill } from "./ui";
type P = { id: string; amount_inr: number; purpose: string; status: string };
export function PayState({ p, stuck }: { p: P; stuck?: boolean }) {
  return stuck ? <Pill tone="bad">Paid, not delivered</Pill> : p.status === "paid" ? <Pill tone="good">Paid</Pill> : p.status === "refunded" ? <Pill tone="wait">Refunded</Pill> : p.status === "created" ? <Pill>Not finished</Pill> : <Pill tone="bad">Failed</Pill>;
}
const BACK: Record<string, string> = { unlock: "Lock the report again", week_pass: "End the Week Pass and take back what is unused", verified: "Take the certificate back", cv_build: "Lock the CV rewrite again", ats_check: "Take back the check if it is unused", english_test: "Take back the test if it is unused" };
export function RefundButton({ p, who, missing }: { p: P; who?: string | null; /** Paid for, but it never arrived. */ missing?: boolean }) {
  const back = missing ? "" : p.purpose in PACKS ? "Take back the interviews that are unused" : BACK[p.purpose];
  return <Act act="payment.refund" data={{ id: p.id }} className="btn slim bad" ask={{ title: `Refund ${inr(p.amount_inr)}?`, points: [`${PURPOSE[p.purpose] || p.purpose}${who ? `, paid by ${who}` : ""}`, "The whole amount goes back the way they paid, usually in 5 to 7 working days", "Razorpay keeps its fee", ...(missing ? ["It was never delivered, so nothing is taken back and nobody can deliver it later"] : [])], fields: [{ name: "reason", label: "Why (for the log)", need: true, long: 200 }, ...(back ? [{ name: "back", label: back, type: "check" as const, value: true }] : [])], word: "REFUND", yes: `Refund ${inr(p.amount_inr)}`, tone: "bad" }}>Refund</Act>;
}
export const SeeButton = ({ id, who }: { id: string; who?: string | null }) => <Act act="person.see" data={{ id }} ask={{ title: "See what they see", text: `You'll see ${who || "their"}${who ? "'s" : ""} home page as it looks to them. Nothing on it can be pressed, and the change log keeps that you looked.`, fields: [{ name: "why", label: "Why you need to look", need: true, long: 200, place: "They say a report is missing" }], yes: "Open their page" }}>See what they see</Act>;
