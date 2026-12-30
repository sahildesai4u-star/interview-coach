import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { access } from "@/lib/billing";
import { clock, date, mine } from "@/lib/clinics";
import { addressOf, TEST } from "@/lib/config";
import { asText, domainState, needs, rootOf } from "@/lib/domain-rules";
import { ownOf } from "@/lib/home";
import { enquiries } from "@/lib/requests";
import { stateOf } from "@/lib/view";
import { APPROVAL_DAYS } from "@/lib/workdays";
import { Front } from "@/components/front";
import { SiteMini } from "@/components/mini";
import { Shell } from "../shell";
import { OwnDomain } from "./domain";
export const metadata: Metadata = { title: "Address" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, m = await mine(id);
  if (!m) redirect("/login");
  const { c, who } = m, now = clock(c), open = c.live ? (await enquiries(c)).filter((x) => !x.done).length : 0, ours = addressOf(c.slug), d = c.domain, live = access(c, now).open;
  const list = d ? needs(d.name, d.code) : [];
  return <Shell c={c} who={who} at="address" open={open}><main className="narrow split plan addrpage">
    <div>
      <h1>Your address</h1>
      <p className="lead"><b>{ours}</b> is yours while your plan is on. {live ? "It is open now." : c.approvedAt ? "It opens when your site is on." : "It opens once we have approved your site and you turn it on."}</p>
      <h2>Your own domain</h2>
      <OwnDomain id={id} owner={c.email === who.email} may={Boolean(c.approvedAt) && !c.held && c.status !== "declined"} ours={ours} days={APPROVAL_DAYS} test={TEST}
        d={d ? { name: d.name, root: rootOf(d.name), state: domainState(d), lines: d.lines, checkedAt: d.checkedAt, since: d.badAt ? date(d.badAt) : "", needs: list, text: asText(d.name, list) } : null} />
    </div>
    <div><Front name={c.draft.name.en || c.apply.clinic} up={stateOf(c, now).up} plate={ownOf(c)} plateNote={ownOf(c) === ours ? undefined : `and ${ours}`}><SiteMini site={c.draft} line={c.draft.tagline.en || c.apply.kind} id={c.id} /></Front></div>
  </main></Shell>;
}
