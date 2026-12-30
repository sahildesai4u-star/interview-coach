import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { clock, mine } from "@/lib/clinics";
import { enquiries } from "@/lib/requests";
import { isOn, readyToTurnOn } from "@/lib/billing";
import { addressOf, TRIAL_DAYS } from "@/lib/config";
import { ownOf } from "@/lib/home";
import { dayName } from "@/lib/workdays";
import { findings, onlyFactsChanged } from "@/lib/rules";
import { Shell, siteUrl } from "./shell";
import { Builder } from "./builder";
export const metadata: Metadata = { title: "Your site" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, m = await mine(id);
  if (!m) redirect("/login");
  const { c, who } = m, open = c.live ? (await enquiries(c)).filter((x) => !x.done).length : 0, ready = readyToTurnOn(c);
  return <Shell c={c} who={who} at="site" open={open}><Builder id={id} first={c.draft} live={c.live} status={c.status} note={c.held ? "" : c.reviewNote} built={c.ai.steps > 0} address={ready ? addressOf(c.slug) : ownOf(c)} url={siteUrl(c)} checks={findings(c.draft)} factsOnly={c.live ? onlyFactsChanged(c.live, c.draft) : false} area={c.apply.area} now={clock(c)} ready={ready} owner={who.email === c.email} due={c.status === "review" && c.dueBy ? dayName(c.dueBy) : ""} working={isOn(c)} trialDays={TRIAL_DAYS} /></Shell>;
}
