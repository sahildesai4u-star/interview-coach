import { admit } from "@/lib/admin";
import { emailConfigured } from "@/lib/email";
import { overview } from "@/lib/websites";
import type { Overview } from "@/lib/websites-types";
import { PRACTICE } from "@/lib/practice/flag";
import { ago } from "@/lib/admin/ist";
import { Act } from "@/components/admin/act";
import { EmailSetup, RunCheck } from "@/components/admin/health-tools";
import { Filter, None, Page, Pill, Sheet, type Tone } from "@/components/admin/ui";

type Line = [string, string, Tone, string];
export default async function Health({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { admin, level } = await admit(), show = (await searchParams).show === "fixed" ? "fixed" : "open", t = Date.now(), ping = await admin.from("app_settings").select("key").limit(1), took = Date.now() - t;
  const [{ data: errors }, { count: open }, { data: lastAi }, web] = await Promise.all([admin.from("app_errors").select("*").eq("status", show).order("last_at", { ascending: false }).limit(60), admin.from("app_errors").select("id", { count: "exact", head: true }).eq("status", "open"), admin.from("ai_usage").select("ok, created_at").order("created_at", { ascending: false }).limit(20), overview()]);
  const w = "error" in web ? null : (web as Overview).health, names = "error" in web ? undefined : (web as Overview).names, badAi = (lastAi || []).filter((x) => !x.ok).length, has = (k: string) => Boolean((process.env[k] || "").trim()), sim = "Practice copy";
  const lines: Line[] = [
    ["Database", ping.error ? "Not answering" : "Working", ping.error ? "bad" : "good", ping.error ? "Pages can't load people or payments." : `Answered in ${took} ms`],
    ["AI", !lastAi?.length ? "Not used yet" : badAi > 5 ? "Struggling" : "Working", badAi > 5 ? "bad" : lastAi?.length ? "good" : "calm", lastAi?.length ? `${20 - badAi >= lastAi.length ? "All" : lastAi.length - badAi} of the last ${lastAi.length} requests worked, newest ${ago(lastAi[0].created_at)}` : "The first request shows here."],
    ["Payments", PRACTICE ? sim : has("RAZORPAY_KEY_ID") && has("RAZORPAY_KEY_SECRET") ? "Connected" : "Not set up", PRACTICE ? "calm" : has("RAZORPAY_KEY_ID") ? "good" : "bad", PRACTICE ? "No real money moves here." : has("RAZORPAY_WEBHOOK_SECRET") ? "Razorpay also tells us by itself when someone pays." : "Razorpay's own messages aren't set up."],
    ["Email", PRACTICE ? sim : emailConfigured() ? "Connected" : "Not set up", PRACTICE ? "calm" : emailConfigured() ? "good" : "bad", PRACTICE ? "Emails are only listed, never sent." : has("INBOUND_EMAIL_SECRET") ? "Answers by email come back as tickets." : "Answers by email don't come back yet."],
    ["Website builder", w ? "Working" : "Not reachable", w ? "good" : "bad", w ? "It answered just now." : (web as { error: string }).error],
    ...(w ? ([["Website payments", { off: "Not set up", practice: "Practice bank", test: "Razorpay test", live: "Connected" }[w.pay], w.pay === "live" ? "good" : "calm", w.pay === "live" ? "Real Autopay." : "No real money moves."], ["Website emails", { on: "Connected", off: "Not set up", test: "To support only" }[w.mail], w.mail === "on" ? "good" : w.mail === "off" ? "wait" : "calm", w.mail === "test" ? "Test emails reach only the support inbox." : w.mail === "off" ? "Businesses don't get emails yet." : "Approval and payment emails go out."], ["WhatsApp", { on: "Connected", off: "Not set up", practice: "Practice phones" }[w.whatsapp], w.whatsapp === "on" ? "good" : "calm", w.whatsapp === "on" ? "Requests go to each business." : "Needs your Meta business account."], ["Google Maps", { on: "Connected", off: "Not set up", practice: "Practice" }[w.maps], w.maps === "on" ? "good" : "calm", w.maps === "on" ? "Fills in details from a Maps link." : "Needs a Google Maps key."], ...(names ? [["Website addresses", `${names.used} of about ${names.most}`, names.used >= names.most - 5 ? "bad" : names.used >= names.most - 15 ? "wait" : "good", "Counted from our records. Netlify advises at most 50 names for one project, and a customer's own domain takes two."]] : [])] as Line[]) : []),
  ];
  return (
    <Page title="Health and errors" sub="Is everything Proveo leans on working, and what went wrong lately.">
      <Sheet flat><table className="tbl stackable"><tbody>{lines.map(([n, s, tone, more]) => <tr key={n}><td><b>{n}</b><small>{more}</small></td><td style={{ textAlign: "right" }}><Pill tone={tone}>{s}</Pill></td></tr>)}</tbody></table></Sheet>
      <Sheet flat title="Problems" sub="The same problem is one line with a count. Marked as fixed, it opens again by itself if it comes back." action={<Filter base="/admin/health" name="show" now={show === "fixed" ? "fixed" : ""} of={[["", "Open", open ?? 0], ["fixed", "Fixed"]]} />}>
        {errors?.length ? <table className="tbl stackable" style={{ marginTop: 8 }}><thead><tr><th>Problem</th><th className="r">Times</th><th>Last seen</th><th /></tr></thead><tbody>{errors.map((e) => <tr key={e.id}><td><b>{e.title}</b><small>{e.detail}</small></td><td className="r" data-l="Times">{e.count}</td><td data-l="Last seen">{ago(e.last_at)}{e.fixed_by && <small>fixed by {e.fixed_by}</small>}</td><td><div className="acts"><Act act="error.fixed" data={{ id: e.id, on: show === "open" }} className="btn slim">{show === "open" ? "Mark fixed" : "Open again"}</Act></div></td></tr>)}</tbody></table> : <None title={show === "open" ? "No open problems" : "Nothing marked as fixed yet"} />}
      </Sheet>
      <Sheet title="Try every AI step" sub="Runs questions, a report, a CV rewrite, English scoring and the employer steps once on made-up data. It takes about a minute and costs about ₹10."><RunCheck /></Sheet>
      {level === "super" && !PRACTICE && <Sheet title="Incoming email" sub="Turns emails to support into tickets. Needed once."><EmailSetup /></Sheet>}
    </Page>
  );
}
