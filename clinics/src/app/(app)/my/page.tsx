import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { session } from "@/lib/session";
import { account } from "@/lib/account";
import { clinicsOf, clock } from "@/lib/clinics";
import { addressOf } from "@/lib/config";
import { readyToTurnOn } from "@/lib/billing";
import { dayName } from "@/lib/workdays";
import { stateOf } from "@/lib/view";
import { Front } from "@/components/front";
import { Mini } from "@/components/mini";
import { Foot, Head } from "../chrome";
export const metadata: Metadata = { title: "My sites" };
export default async function My() {
  const who = await session();
  if (!who) redirect("/login");
  const [list, a] = await Promise.all([clinicsOf(who.email), account(who.email)]);
  return (<><Head who={who} /><main className="narrow wide"><h1>My sites</h1>
    {list.length ? <ul className="street">{list.map((c) => { const s = stateOf(c, clock(c)); return (
      <li key={c.id}><Link href={`/c/${c.id}`}><Front name={c.draft.name.en || c.apply.clinic} up={s.up} plate={addressOf(c.slug)}><Mini world={c.draft.world} tone={c.draft.tone} line={c.draft.tagline.en || c.apply.kind} /></Front><span className={`state ${s.tone}`}>{s.label}</span>{readyToTurnOn(c) ? <b className="todo">Open it to turn it on</b> : c.status === "review" && c.dueBy ? <small>We answer by {dayName(c.dueBy)}</small> : null}</Link></li>); })}</ul>
      : <p>Nothing here yet for {who.email}.</p>}
    {list.length < 3 && <p><Link className="btn two" href="/register">{list.length ? "Build another site" : "Build your site"}</Link></p>}
    <p className="small">Signed in as {who.email}. {a?.second?.on ? "Your authenticator is on." : "You can add an authenticator app as a second step."} <Link href="/my/security">Sign-in and security</Link></p>
  </main><Foot /></>);
}
