import Link from "next/link";
import { notFound } from "next/navigation";
import { admit } from "@/lib/admin";
import { DAY, dayTime, fullDay, inr, within } from "@/lib/admin/ist";
import { rupees } from "@/lib/budget";
import { oneSite, openAt } from "@/lib/websites";
import type { SiteFull } from "@/lib/websites-types";
import { Act } from "@/components/admin/act";
import { Notes } from "@/components/admin/notes";
import { SiteDecide, SiteWrite } from "@/components/admin/site-decide";
import { SiteLook } from "@/components/admin/site-look";
import { Facts, None, Page, Pill, Say, Sheet } from "@/components/admin/ui";
import { Away, DomainPill, Due, Reach, Runs, State, tel } from "@/components/admin/web-bits";

/** Their own domain: what its settings say, and the one step that only Proveo can do. */
function Domain({ s, boss }: { s: SiteFull; boss: boolean }) {
  const d = s.domain, check = <Act act="web.domain-check" data={{ id: s.id }}>Check now</Act>;
  if (!d) return <Sheet id="domain" title="Own domain" sub={`They use ${s.address}. ${s.approved ? "The owner can connect a domain on their page, under Address." : "They can connect a domain once you have approved the site."}`}>{boss && s.approved && !s.held && <Act act="web.domain-set" data={{ id: s.id }} ask={{ title: `Connect a domain for ${s.name}`, points: ["For an owner who asks you to, or whose name the page refused by mistake", "The owner still has to change the settings where they bought it", `${s.address} goes on working`], fields: [{ name: "domain", label: "Their domain", need: true, long: 300 }], yes: "Save it" }}>Enter it for them</Act>}</Sheet>;
  const wrong = d.lines.filter((l) => !l.ok), fine = d.lines.length > 0 && !wrong.length;
  return (
    <Sheet id="domain" title="Own domain" action={<DomainPill d={d} />} sub={<><b>{d.name}</b>, beside {s.address}, which works all the time.</>}>
      {d.state === "ours" && <><p>Their settings are right. One step is yours:</p>
        <ol className="how"><li>Does <b>{d.name}</b> fit this business? If it looks like someone else&apos;s name, write to them first and add nothing.</li><li>In Netlify, open the project <b>proveo-in</b>, then <b>Domain management</b>. Choose <b>Add domain alias</b> and type <b>{d.name}</b>.{d.root && <> Netlify adds www.{d.name} by itself.</>}</li><li>Wait until Netlify lists it under <b>HTTPS</b>. That usually takes a few minutes. If it isn&apos;t there after an hour, press <b>Renew certificate</b>.</li><li>Press Check now here. When it opens, the owner gets an email.</li></ol></>}
      {d.state === "todo" && <p>{d.lines.length ? "The owner still has to change these settings where they bought the domain:" : "The owner has the steps and hasn't checked them yet. There is nothing for you to do."}</p>}
      {d.state === "on" && <p>It has opened the site since {fullDay(d.since)}. We look at it every morning.</p>}
      {d.state === "down" && <Say tone="bad">It hasn&apos;t opened the site since {fullDay(d.since)}. {fine ? <>Its settings are right, so look in Netlify: is it still under Domain management, and is it on the certificate?</> : <>The owner has to put this right. If it stays like this for a week, remove {d.root ? <>{d.name} and www.{d.name}</> : d.name} in Netlify.</>}</Say>}
      {wrong.length > 0 && <ul className="line">{wrong.map((l, i) => <li key={i}>{l.say}</li>)}</ul>}
      <div className="acts" style={{ marginTop: 16 }}>{check}{boss && <Act act="web.domain-drop" data={{ id: s.id }} className="btn bad" ask={{ title: `Take ${d.name} out?`, points: [`Visitors go on at ${s.address}`, ...(d.state === "todo" ? [] : ["Remove it in Netlify too, under Domain management"]), "The owner can connect it again"], yes: "Take it out", tone: "bad" }}>Take it out</Act>}{d.checkedAt && <span className="quiet small">Checked {dayTime(d.checkedAt)}</span>}</div>
    </Sheet>
  );
}

/** One sentence on where this site stands and what comes next. */
function stand(s: SiteFull): { tone?: "wait" | "bad" | "good"; text: string } | null {
  const day = (t: number | null) => (t ? fullDay(t) : "");
  if (s.state === "held") return { tone: "bad", text: `You switched this site off. They read: “${s.note}”${s.autopay === "on" ? " Their Autopay still runs, so stop it below if the site stays off." : ""}` };
  if (s.state === "grace") return { tone: "bad", text: "A payment failed. The site stays open for a few days while the bank tries again, then pauses by itself." };
  if (s.state === "paused") return { tone: "bad", text: "The site is paused, because the free days are over and no payment is set up. Visitors see the name, phone and address. It opens again the moment they turn on Autopay, or when you add free days." };
  if (s.state === "ready") return { tone: "wait", text: `Approved on ${day(s.approvedAt)}. The owner hasn't turned it on yet, so the free days haven't started.` };
  if (s.state === "changes") return { tone: "wait", text: `You asked for a change: “${s.note}”` };
  if (s.state === "declined") return { text: `Declined. They read: “${s.note}”` };
  if (s.state === "building") return { text: "The owner is still building. There is nothing to check yet." };
  if (s.state === "trial" && !s.back) return { tone: s.autopay === "on" ? "good" : undefined, text: s.autopay === "on" ? `In the free days until ${day(s.trialEndsAt)}. Autopay is set, and the first payment is taken then.` : `In the free days, which end ${within(s.trialEndsAt!, s.now)}, on ${day(s.trialEndsAt)}. Without Autopay the site pauses then.` };
  if (s.back) return { tone: "wait", text: `The site is open. You asked for a change to the new version: “${s.note}”` };
  if (s.state === "ending") return { tone: "wait", text: `They stopped Autopay. The site stays open until ${day(s.paidUntil ?? s.trialEndsAt)}.` };
  return null;
}
export default async function Site({ params }: { params: Promise<{ id: string }> }) {
  const { admin, level } = await admit(), { id } = await params, boss = level === "super";
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  const s = await oneSite(id);
  if ("error" in s) { if (/wasn't found/.test(s.error)) notFound(); return <Away title="Site" why={s.error} />; }
  const where = stand(s), url = openAt(s.url), paid = s.charges.reduce((n, c) => n + c.inr, 0), autopay = ["on", "failed"].includes(s.autopay), press = s.domain?.state === "ours" || s.domain?.state === "down";
  return (
    <Page back={s.waiting ? ["/admin/websites/approvals", "Approvals"] : ["/admin/websites/sites", "Sites"]} title={s.name}
      sub={<span className="under"><State s={s} />{s.update && <Pill tone="wait">Changes to check</Pill>}{s.waiting && <Due s={s} />}<span>{url ? <a className="link" href={url} target="_blank" rel="noopener noreferrer">{s.address}</a> : s.address}</span></span>}
      actions={<Reach phone={s.owner.phone} email={s.owner.email} hello={`Hello ${s.owner.name}, this is Proveo, about the website of ${s.name}. `} />}>
      <div className="review">
        <div className="stack">
          {where && <Say tone={where.tone}>{where.text}</Say>}
          {press && <Domain s={s} boss={boss} />}
          {s.waiting && <Sheet title={s.update ? "Check the changes" : "Check before it opens"} sub={s.dueAt ? `You promised an answer by ${fullDay(s.dueAt)}.` : undefined}><SiteDecide key={s.stamp} id={s.id} seen={s.stamp} name={s.name} checks={s.checks} must={s.must} approved={s.approved} boss={boss} /></Sheet>}
          {s.diff && <Sheet flat title="What changed" sub="Against the version visitors see now.">{s.diff.length ? <table className="tbl stackable diff"><thead><tr><th>Part</th><th>Before</th><th>Now</th></tr></thead><tbody>{s.diff.map((d, i) => <tr key={i}><td><b>{d.what}</b></td><td data-l="Before">{d.was ? <del>{d.was}</del> : <span className="quiet">Not there</span>}</td><td data-l="Now">{d.now ? <ins>{d.now}</ins> : <span className="quiet">Removed</span>}</td></tr>)}</tbody></table> : <None title="Nothing differs from the open version" />}</Sheet>}
          <Sheet title="What they told us"><Facts of={[...s.facts.map((f): [string, React.ReactNode, boolean?] => [f.label, f.warn ? <>{f.value}<small>{f.warn}</small></> : f.value, Boolean(f.warn)])]} /></Sheet>
          <Sheet id="talk" title="Messages" action={s.asked ? <Pill tone="wait">They are waiting for an answer</Pill> : undefined}>{s.talk.length > 0 && <ul className="talk" style={{ marginBottom: 16 }}>{s.talk.map((t, i) => <li key={i} className={t.from === "proveo" ? "us" : ""}>{t.text}<small>{t.from === "proveo" ? t.by || "Proveo" : s.owner.name}, {dayTime(t.at)}</small></li>)}</ul>}<SiteWrite id={s.id} /></Sheet>
          <Sheet title="Money" action={<span className="num quiet">{inr(paid)} so far</span>}>
            <Facts of={[["Autopay", s.autopay === "on" ? `On, ${inr(s.priceInr)} a month` : s.autopay === "failed" ? "The last payment failed" : s.autopay === "stopping" ? "Stopping" : "Off", s.autopay === "failed"], ["Turned on", s.openedAt ? fullDay(s.openedAt) : "Not yet"], ["Free days end", s.trialEndsAt ? fullDay(s.trialEndsAt) : "They haven't started"], s.nextCharge ? ["Next payment", fullDay(s.nextCharge)] : null, s.paidUntil ? ["Paid until", fullDay(s.paidUntil)] : null, ["AI cost so far", `₹${rupees(s.ai.micro).toFixed(1)}, ${s.ai.steps} step${s.ai.steps === 1 ? "" : "s"}`], s.bank ? ["Razorpay subscription", s.bank] : null]} />
            {s.charges.length > 0 && <ul className="line" style={{ marginTop: 18 }}>{s.charges.slice(0, 12).map((c) => <li key={c.id}><b>{inr(c.inr)}</b><small>{dayTime(c.at)}, {c.id}</small></li>)}</ul>}
          </Sheet>
          {s.domain !== undefined && !press && <Domain s={s} boss={boss} />}
          <Sheet title="Requests from visitors" sub="How many, never who. Their customers' names stay with the business."><Facts of={[["Last 90 days", s.requests.total], ["This week", s.requests.week], ["Not answered", s.requests.waiting], ["WhatsApp", s.wa.state === "on" ? `On, ${tel(s.wa.number)}` : s.wa.state === "waiting" ? "Waiting for a yes on that phone" : "Off"]]} /></Sheet>
          <Notes admin={admin} about={`site:${s.id}`} />
          <Sheet title="What you can change">
            <ul className="controls">
              {boss && s.trialEndsAt && !autopay && !s.held && <li><div><b>Add free days</b><p>{s.trialEndsAt > s.now ? "Moves their last free day." : "Opens the site again."} They get an email.</p></div><Act act="web.days" data={{ id: s.id }} ask={{ title: `More free days for ${s.name}`, points: [`Now they end ${fullDay(s.trialEndsAt)}`, "Nothing is charged before the new day", "The owner gets an email"], fields: [{ name: "days", label: "How many days", type: "number", need: true, min: 1, max: 60, value: 7 }], yes: "Add them" }}>Add days</Act></li>}
              {boss && s.approved && (s.held ? <li><div><b>Switch the site on again</b><p>Visitors see it at once, if its plan is running.</p></div><Act act="web.release" data={{ id: s.id }} className="btn good" ask={{ title: `Switch ${s.name} on again?`, text: "They get an email that the site is back.", yes: "Switch it on" }}>Switch on</Act></li>
                : <li><div><b>Switch the site off</b><p>Nobody can open it until you switch it on again.</p></div><Act act="web.hold" data={{ id: s.id }} className="btn bad" ask={{ title: `Switch ${s.name} off?`, points: ["Visitors see that the page isn't there", "The owner reads your reason by email", ...(autopay ? ["Their Autopay keeps running until you stop it"] : [])], fields: [{ name: "note", label: "Why? They read this", type: "area", need: true, long: 600, rows: 3 }], yes: "Switch it off", tone: "bad" }}>Switch off</Act></li>)}
              {boss && autopay && <li><div><b>Stop Autopay</b><p>No more payments. The site stays open until the paid days end.</p></div><Act act="web.autopay" data={{ id: s.id }} className="btn bad" ask={{ title: `Stop Autopay for ${s.name}?`, points: ["The bank takes no further payment", s.paidUntil && s.paidUntil > s.now ? `The site stays open until ${fullDay(s.paidUntil)}` : "The site pauses when its open days end", "Only the owner can turn it on again", "The owner gets an email"], yes: "Stop it", tone: "bad" }}>Stop Autopay</Act></li>}
              {boss && s.secondOn && <li><div><b>Switch off their authenticator</b><p>For an owner who lost their phone and paper codes.</p></div><Act act="web.second" data={{ id: s.id }} ask={{ title: "Switch off their authenticator?", points: ["Call the number on their site first, and make sure it is them", "They can sign in with their email alone until they set it up again", "They get an email about it"], fields: [{ name: "sure", label: "I called them and it is them", type: "check", need: true }], yes: "Switch it off", tone: "bad" }}>Switch off</Act></li>}
              {boss && <li><div><b>Delete the site and its data</b><p>For an owner who asks for it. It can&apos;t be undone.</p></div><Act act="web.erase" data={{ id: s.id }} className="btn bad" ask={{ title: `Delete ${s.name}?`, points: ["The site, its photos and all requests go for good", ...(autopay ? ["Autopay is stopped first"] : []), `${s.address} becomes free for someone else`, ...(s.domain && s.domain.state !== "todo" ? [`Remove ${s.domain.name} in Netlify afterwards`] : [])], fields: [{ name: "typed", label: `Type ${s.slug} to go on`, need: true }], yes: "Delete it", tone: "bad" }}>Delete</Act></li>}
              {!boss && <li><p className="quiet">Only a full admin can change a site. You can write to the owner and keep notes.</p></li>}
            </ul>
          </Sheet>
          <div className="cols even">
            <Sheet title="What has happened">{s.log.length ? <ul className="line">{s.log.slice(0, 20).map((l, i) => <li key={i}>{l.what}<small>{dayTime(l.at)}{l.by && `, by ${l.by}`}</small></li>)}</ul> : <None title="Nothing yet" />}</Sheet>
            <Sheet title="Emails about it" sub="Subject and day. The words aren't kept.">{s.emails.length ? <ul className="line">{s.emails.slice(0, 20).map((m, i) => <li key={i}>{m.subject[0]?.toUpperCase() + m.subject.slice(1)}{m.went === "failed" && <> <Pill tone="bad">Didn&apos;t go out</Pill></>}<small>{m.to === "owner" ? "To the owner" : "To you"}, {dayTime(m.at)}</small></li>)}</ul> : <None title="No emails yet" />}</Sheet>
          </div>
          <p className="quiet small">Applied {fullDay(s.createdAt)}. <Runs s={s} />. {s.sample ? "This is a made-up business for testing." : ""} <Link className="link" href="/admin/activity?show=website">Change log</Link>{s.now - Date.now() > DAY / 2 && `. This test site's clock is ${Math.round((s.now - Date.now()) / DAY)} days ahead.`}</p>
        </div>
        <SiteLook src={openAt(s.look)} live={s.update ? url : ""} name={s.name} />
      </div>
    </Page>
  );
}
