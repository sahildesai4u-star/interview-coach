// "Approval takes 2 working days", said as a date. Working days are Monday to Friday, in India's time, without Maharashtra's public holidays.
export const APPROVAL_DAYS = 2;
const DAY = 86_400_000, IST = 330 * 60_000;

// Only the holidays that fall on a Monday to Friday matter here.
// 2027: Maharashtra's list of 21 December 2026 (Sarvasu-1126/C.R.146/Japuk (29)). Lists differ on Holi, so both days are left out. Add each new year's list in December;
// until then only the three national days that never move are left out.
const LISTS: Record<string, string[]> = {
  "2027": ["2027-01-26", "2027-02-19", "2027-03-10", "2027-03-22", "2027-03-23", "2027-03-26", "2027-04-07", "2027-04-14", "2027-04-15", "2027-04-19", "2027-05-17", "2027-05-20", "2027-06-16", "2027-10-29"],
};
const FIXED = ["01-26", "08-15", "10-02", "12-25"];
export const listFor = (year: string) => LISTS[year] ?? null;
/** Every public holiday known here, as 2027-01-26. Proveo's admin shows them beside its own days off. */
export const HOLIDAYS = [...new Set(Object.keys(LISTS).flatMap((y) => [...LISTS[y], ...FIXED.map((d) => `${y}-${d}`)]))].sort();

export const isoOf = (ms: number) => new Date(ms + IST).toISOString().slice(0, 10);
/** 23:59 in India on that day. */
const endOf = (iso: string) => Date.parse(`${iso}T23:59:00+05:30`);
export const isoOk = (s: string) => /^20\d\d-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;

/** `off` holds extra days when nobody at Proveo is there to check sites. */
export function isWorkday(iso: string, off: readonly string[] = []) {
  const wd = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return wd !== 0 && wd !== 6 && !FIXED.includes(iso.slice(5)) && !(LISTS[iso.slice(0, 4)] ?? []).includes(iso) && !off.includes(iso);
}
/** The end of the nth working day after the day something was sent. The day it was sent never counts. */
export function dueAfter(sent: number, off: readonly string[] = [], days = APPROVAL_DAYS) {
  let t = Date.parse(`${isoOf(sent)}T00:00:00Z`), left = days;
  for (let i = 0; i < 60 && left > 0; i++) { t += DAY; if (isWorkday(new Date(t).toISOString().slice(0, 10), off)) left--; }
  return endOf(new Date(t).toISOString().slice(0, 10));
}
/** How a waiting site stands: in time, due today, or late. */
export const standing = (due: number, now: number): "ok" | "today" | "late" => (now > due ? "late" : isoOf(due) === isoOf(now) ? "today" : "ok");
export const dayName = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" });
