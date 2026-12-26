import { admit } from "@/lib/admin";
import { ago, clock, DAY, dayKey, dayTime, lastDays, shortDay, dayStart } from "@/lib/admin/ist";
import { Act } from "@/components/admin/act";
import { None, Page, Pill, Sheet } from "@/components/admin/ui";
const JOBS: { id: string; name: string; what: string; at: string; people?: string }[] = [
  { id: "billing", name: "Employer billing", what: "Applies planned plan changes, marks payments as due, closes workspaces that left, and deletes CVs of ended openings.", at: "8:30 am", people: "Employers may get a bill by email, and CVs of ended openings are deleted." },
  { id: "reminders", name: "Reminder emails", what: "Reminds candidates about an interview invitation or a report they haven't opened.", at: "10:00 am", people: "People who are due a reminder get it now. Nobody gets the same one twice." },
  { id: "team-digest", name: "Daily summary to you", what: "Emails support about interviews that got stuck and new people.", at: "10:00 am", people: "One email to support." },
  { id: "indexnow", name: "Tell search engines", what: "Sends pages that changed to Bing and others.", at: "10:30 am" },
];
export default async function Jobs() {
  const { admin, level } = await admit(), now = Date.now(), days = lastDays(14, now), { data } = await admin.from("job_runs").select("*").gte("created_at", new Date(dayStart(days[0])).toISOString()).order("created_at", { ascending: false }).limit(600), runs = data || [];
  return (
    <Page title="Daily jobs" sub="Work that Proveo does by itself every day. Times are India time.">
      {JOBS.map((j) => { const mine = runs.filter((r) => r.job === j.id), last = mine[0], late = !last || now - Date.parse(last.created_at) > 1.5 * DAY; return (
        <Sheet key={j.id} title={<>{j.name} {!last ? <Pill>No run kept yet</Pill> : !last.ok ? <Pill tone="bad">Failed</Pill> : late ? <Pill tone="wait">Didn&apos;t run today</Pill> : <Pill tone="good">Working</Pill>}</>} sub={`${j.what} Runs around ${j.at}.`}
          action={level === "super" ? <Act act="job.run" data={{ job: j.id }} className="btn slim" ask={{ title: `Run “${j.name}” now?`, text: j.people || "It is safe to run at any time.", yes: "Run it" }}>Run now</Act> : undefined}>
          <div className="ticks" role="img" aria-label={`Last 14 days: ${mine.filter((r) => r.ok).length} good runs, ${mine.filter((r) => !r.ok).length} failed`}>{days.map((d) => { const r = mine.filter((x) => dayKey(x.created_at) === d), bad = r.some((x) => !x.ok); return <i key={d} data-is={!r.length ? "none" : bad ? "bad" : "ok"} title={`${shortDay(dayStart(d))}: ${!r.length ? "no run" : bad ? "failed" : "good"}`} />; })}</div>
          {last ? <p style={{ marginTop: 10 }}><b>{last.note || "Done"}</b><br /><span className="quiet">{ago(last.created_at, now)}, took {(last.ms / 1000).toFixed(1)} s{last.by_email ? `, started by ${last.by_email}` : ""}</span></p> : <p className="quiet" style={{ marginTop: 10 }}>The first run after going live shows here.</p>}
        </Sheet>); })}
      <Sheet flat title="Every run, last 14 days">{runs.length ? <table className="tbl stackable"><thead><tr><th>Job</th><th>What it said</th><th className="r">Took</th><th>When</th></tr></thead><tbody>{runs.slice(0, 60).map((r) => <tr key={r.id}><td><b>{JOBS.find((j) => j.id === r.job)?.name || r.job}</b></td><td data-l="Said">{r.ok ? r.note : <Pill tone="bad">{r.note || "Failed"}</Pill>}</td><td className="r" data-l="Took">{(r.ms / 1000).toFixed(1)} s</td><td data-l="When"><span title={clock(r.created_at)}>{dayTime(r.created_at)}</span></td></tr>)}</tbody></table> : <None title="No runs kept yet" />}</Sheet>
    </Page>
  );
}
