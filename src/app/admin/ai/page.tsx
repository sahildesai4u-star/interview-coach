import { admit } from "@/lib/admin";
import { all, sum } from "@/lib/admin/all";
import { DAY, dayKey, dayStart, fullDay, inr, lastDays, monthName, shortDay } from "@/lib/admin/ist";
import { rupees, USD_INR } from "@/lib/admin/pulse";
import { siteSettings } from "@/lib/site-settings";
import { overview } from "@/lib/websites";
import type { Overview } from "@/lib/websites-types";
import { Act } from "@/components/admin/act";
import { Bars } from "@/components/admin/bars";
import { Meter, None, Num, Page, Rows, Say, Sheet } from "@/components/admin/ui";

const NAMES: Record<string, string> = { interview_questions: "Writing interview questions", interview_feedback: "Making reports", cv_summary: "Reading CVs", guest_try_feedback: "Free tries on the home page", cv_screen: "Screening CVs for employers", gussa_call: "The Gussa Test", ats_report: "ATS checks", resume: "CV rewrites", speaking_grade: "Scoring spoken English", question_bank: "Question banks for employers", employer_report: "Reports for employers", cv_follow_ups: "Questions about a CV" };
type U = { created_at: string; feature: string; model: string; micro: number; ok: boolean; ms: number };
export default async function AiCost() {
  const { admin, level } = await admit(), now = Date.now(), days = lastDays(30, now), from = new Date(Math.min(dayStart(days[0]), dayStart(`${dayKey(now).slice(0, 7)}-01`))).toISOString();
  const [use, { ai_budget: b }, web] = await Promise.all([all<U>(() => admin.from("ai_usage").select("created_at, feature, model, micro, ok, ms").gte("created_at", from).order("id"), 200_000), siteSettings(), overview()]);
  const month = dayKey(now).slice(0, 7), mine = use.filter((u) => dayKey(u.created_at).startsWith(month)), spent = rupees(sum(mine, (u) => Number(u.micro))), date = Number(dayKey(now).slice(8)), len = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();
  // A guess for the whole month, from the last seven full days.
  const week = rupees(sum(use.filter((u) => Date.parse(u.created_at) > now - 7 * DAY), (u) => Number(u.micro))) / 7, guess = spent + week * (len - date), part = b.monthInr ? spent / b.monthInr : 0;
  const by = new Map<string, number>(); for (const u of mine) by.set(u.feature, (by.get(u.feature) || 0) + Number(u.micro));
  const w = "error" in web ? null : (web as Overview), webMonth = w ? rupees(sum(w.ai.days.filter((d) => d.day.startsWith(month)), (d) => d.micro)) : 0, sites = w ? w.sites.filter((s) => s.ai.micro).sort((x, y) => y.ai.micro - x.ai.micro).slice(0, 8) : [], failed = mine.filter((u) => !u.ok).length;
  return (
    <Page title="AI cost" sub={`${w ? `Claude has cost ${inr(spent + webMonth)} in ${monthName(now)}: ${inr(spent)} for interviews and ${inr(webMonth)} for websites.` : `What Claude has cost in ${monthName(now)} on the interview site.`} Worked out from each request's size at ${inr(USD_INR)} to the dollar, so the real bill can differ a little.`}>
      <Sheet title={b.monthInr ? `Interviews: ${inr(spent)} of ${inr(b.monthInr)}` : `Interviews: ${inr(spent)} so far`} sub={b.monthInr ? `At this pace the month ends near ${inr(guess)}.` : `No budget is set. At this pace the month ends near ${inr(guess)}.`} action={level === "super" ? <Act act="budget.save" className={b.monthInr ? "btn slim" : "btn main slim"} ask={{ title: "Monthly AI budget", text: "For the interview site.", fields: [{ name: "monthInr", label: "Rupees a month", type: "number", min: 0, value: b.monthInr || "", hint: "Leave it empty for no budget." }, { name: "warnPct", label: "Tell me at this percent", type: "number", min: 10, max: 100, value: b.warnPct, need: true }, { name: "stopFree", label: "When it is used up, pause the free things", type: "check", value: b.stopFree, hint: "The Gussa Test and the free try on the home page. Paid interviews always carry on." }], yes: "Save budget" }}>{b.monthInr ? "Change budget" : "Set a budget"}</Act> : undefined}>
        {b.monthInr > 0 && <><Meter part={part} mark={b.warnPct / 100} tone={part >= 1 ? "bad" : part * 100 >= b.warnPct ? "wait" : undefined} label={`${Math.round(part * 100)} percent of the budget is used`} /><p className="quiet small" style={{ marginTop: 8 }}>{Math.round(part * 100)}% used. The line is where you get an alert, at {b.warnPct}%.{b.stopFree && " Free things pause when it is used up."}</p></>}
      </Sheet>
      <div className="week"><Num label="Interviews, today" value={inr(rupees(sum(use.filter((u) => dayKey(u.created_at) === dayKey(now)), (u) => Number(u.micro))))} /><Num label="Requests for interviews, this month" value={mine.length.toLocaleString("en-IN")} more={failed ? `${failed} failed` : "None failed"} /><Num label="Websites, this month" value={w ? inr(webMonth) : "Not known"} more={w ? `Stops at $${(w.ai.cap / 1e6).toFixed(0)} a day` : undefined} href="#sites" /></div>
      <div className="cols">
        <Sheet title="Interviews, each day"><Bars money what="each day" days={days.map((d) => ({ label: shortDay(dayStart(d)), long: fullDay(dayStart(d)), value: Math.round(rupees(sum(use.filter((u) => dayKey(u.created_at) === d), (u) => Number(u.micro))) * 10) / 10 }))} /></Sheet>
        <Sheet title="Interviews, by use, this month">{by.size ? <Rows of={[...by].sort((a, z) => z[1] - a[1]).map(([k, v]) => ({ label: NAMES[k] || k.replace(/_/g, " "), value: rupees(v) }))} show={(n) => (n < 10 ? `₹${n.toFixed(1)}` : inr(n))} /> : <None title="Nothing yet this month" />}</Sheet>
      </div>
      <Sheet id="sites" title="Websites, by site" sub="Everything the AI has written for a business so far.">{!w ? <Say tone="wait">{(web as { error: string }).error}</Say> : sites.length ? <Rows of={sites.map((s) => ({ label: s.name, value: rupees(s.ai.micro), href: `/admin/websites/${s.id}` }))} show={(n) => `₹${n.toFixed(1)}`} /> : <None title="The AI hasn't built a site yet" />}</Sheet>
    </Page>
  );
}
