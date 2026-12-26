import { admit } from "@/lib/admin";
import { ago, dayTime, fullDay } from "@/lib/admin/ist";
import { sayLog } from "@/lib/admin/say-log";
import { PRACTICE } from "@/lib/practice/flag";
import { SecurityTools } from "@/components/admin/security-tools";
import { Page, Pill, Say, Sheet } from "@/components/admin/ui";
export default async function Security() {
  const { admin, user, state } = await admit(), on = Boolean(state.second?.on), { data } = await admin.from("admin_actions").select("id, action, details, created_at").eq("admin_id", user.id).in("action", ["second_on", "second_off", "second_paper", "signed_others_out", "second_locked", "seen_as", "download"]).order("created_at", { ascending: false }).limit(12);
  return (
    <Page title="Security" sub="How you get into this admin: your ordinary sign-in, then a code from your phone.">
      {PRACTICE && <Say tone="wait">On the real site the authenticator is always on. In this practice copy it starts off, so you can try setting it up here. “Start again” on the strip above turns it off again.</Say>}
      <Sheet title={<>Authenticator {on ? <Pill tone="good">On</Pill> : <Pill tone="wait">Off</Pill>}</>} sub={on ? `On since ${fullDay(state.second!.since!)}. ${state.second!.paper.length} of 8 paper codes left. A browser is asked again after 12 hours.` : "A 6-number code from an app on your phone, asked after the ordinary sign-in."}><SecurityTools on={on} /></Sheet>
      <Sheet title="What is locked in"><ul className="line"><li>Every page and every button checks both steps on the server, not in the browser.</li><li>After 5 wrong codes, the code step is shut for 15 minutes and support gets an email.</li><li>Refunds, deleting an account and pausing the site ask you to type a word first.</li><li>Seeing someone&apos;s page and downloading a list are both written in the change log.</li></ul></Sheet>
      {Boolean(data?.length) && <Sheet title="Your last sign-in changes and downloads"><ul className="line">{data!.map((a) => { const x = sayLog(a); return <li key={a.id}>{x.title}{x.more && `: ${x.more}`}<small title={dayTime(a.created_at)}>{ago(a.created_at)}</small></li>; })}</ul></Sheet>}
    </Page>
  );
}
