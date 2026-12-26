import Link from "next/link";
import { admit } from "@/lib/admin";
import { ago } from "@/lib/admin/ist";
import { openAt, overview } from "@/lib/websites";
import type { Interest } from "@/lib/websites-types";
import { Act } from "@/components/admin/act";
import { Down, Filter, None, Page, Pill, Rows, Search, Sheet, type Tone } from "@/components/admin/ui";
import { Away, Reach, shortOf } from "@/components/admin/web-bits";

const WHEN = { now: "As soon as they can", months: "In a month or two", look: "Just looking" } as const, STEP: Record<Interest["status"], [string, Tone]> = { new: ["New", "wait"], contacted: ["You wrote", "calm"], joined: ["Applied", "good"], closed: ["Closed", "calm"] };
export default async function InterestList({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; run?: string }> }) {
  await admit();
  const [s, o] = await Promise.all([searchParams, overview()]);
  if ("error" in o) return <Away title="Interest list" why={o.error} />;
  const q = (s.q || "").trim().slice(0, 80), low = q.toLowerCase(), show = s.show && s.show in STEP ? s.show : "", run = o.trades.some((t) => t.id === s.run) ? s.run! : "";
  const found = o.interest.filter((x) => (!low || [x.name, x.business, x.area, x.email, x.phone, x.other, x.words].join(" ").toLowerCase().includes(low)) && (!run || x.trade === run)), list = found.filter((x) => !show || x.status === show).slice(0, 200), by = o.trades.map((t) => ({ label: t.label, value: o.interest.filter((x) => x.trade === t.id).length, href: `/admin/websites/interest?run=${t.id}` })).filter((x) => x.value).sort((a, b) => b.value - a.value);
  const start = openAt("/register") || "/register";
  return (
    <Page title="Interest list" sub={o.settings.accepting ? "People who would like a website, but not today. Applications are open, so a short line from you can bring them in." : "People who are waiting for applications to open."} actions={<Down what="interest">Excel</Down>}>
      <div className="cols">
        <div>
          <div className="bar"><Search q={q} place="Name, business or area" keep={{ show, run }} /></div>
          <div className="bar"><Filter base="/admin/websites/interest" name="show" now={show} keep={{ q, run }} of={[["", "All", found.length], ...(Object.keys(STEP) as Interest["status"][]).map((k) => [k, STEP[k][0], found.filter((x) => x.status === k).length] as [string, string, number])]} />{run && <Link className="btn slim" href={`/admin/websites/interest?${new URLSearchParams({ q, show })}`}>{shortOf(o.trades.find((t) => t.id === run)!)}, show all kinds</Link>}</div>
          {list.length ? <ul className="leads">{list.map((x) => (
            <li key={x.id} className="sheet">
              <div className="top"><div><h3>{x.business || x.name}</h3><p>{x.business ? `${x.name}, ` : ""}{x.area || "no area given"}</p></div><Pill tone={STEP[x.status][1]}>{STEP[x.status][0]}</Pill></div>
              <p><b>{x.other ? `“${x.other}”` : x.group}</b>. {WHEN[x.when]}. <span className="quiet">Left {ago(x.at, o.now)}.</span></p>
              {x.words && <blockquote>{x.words}</blockquote>}
              {x.note && <p className="memo">{x.note}</p>}
              <div className="acts">{x.site ? <Link className="btn slim main" href={`/admin/websites/${x.site}`}>See their site</Link> : <Reach phone={x.phone} email={x.email} hello={`Hello ${x.name}, you left your name for a website with Proveo. You can start building it here: ${start.startsWith("https://") ? start : "https://proveo.in/register"}. The first ${o.settings.trialDays} days after it goes live are free. `} />}
                {x.status === "new" && <Act act="web.interest" data={{ id: x.id, status: "contacted" }} className="btn slim">I wrote to them</Act>}
                <Act act="web.interest" data={{ id: x.id }} className="btn slim" ask={{ title: `Note about ${x.business || x.name}`, text: "Only the team sees it.", fields: [{ name: "note", label: "Note", type: "area", value: x.note, long: 1000 }], yes: "Keep note" }}>{x.note ? "Change note" : "Add note"}</Act>
                {x.status === "closed" ? <Act act="web.interest" data={{ id: x.id, status: "new" }} className="btn slim">Open again</Act> : x.status !== "joined" && <Act act="web.interest" data={{ id: x.id, status: "closed" }} className="btn slim">Close</Act>}</div>
            </li>))}</ul> : <Sheet><None title={q ? `Nobody matches “${q}”` : "Nobody here"}>{o.interest.length ? "Choose another filter above." : "The form is on proveo.in, under “Leave your name”."}</None></Sheet>}
        </div>
        <div className="stack"><Sheet title="What they run">{by.length ? <Rows of={by} /> : <None title="Nobody yet" />}</Sheet></div>
      </div>
    </Page>
  );
}
