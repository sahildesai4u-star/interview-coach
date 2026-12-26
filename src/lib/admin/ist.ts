// India time for everything the admin shows. India has no summer time, so a fixed shift is right all year.
export const DAY = 86_400_000, HOUR = 3_600_000, SHIFT = 330 * 60_000;
type At = string | number | Date;
const ms = (t: At) => (typeof t === "number" ? t : new Date(t).getTime());
/** The calendar day in India, "2026-12-26". */
export const dayKey = (t: At) => new Date(ms(t) + SHIFT).toISOString().slice(0, 10);
export const dayStart = (key: string) => Date.parse(`${key}T00:00:00+05:30`);
/** Monday of that week in India. */
export function weekKey(t: At) { const d = new Date(ms(t) + SHIFT), back = (d.getUTCDay() + 6) % 7; return new Date(d.getTime() - back * DAY).toISOString().slice(0, 10); }
export const lastDays = (n: number, now = Date.now()) => Array.from({ length: n }, (_, i) => dayKey(now - (n - 1 - i) * DAY));
export function lastWeeks(n: number, now = Date.now()) { const first = dayStart(weekKey(now)); return Array.from({ length: n }, (_, i) => weekKey(first - (n - 1 - i) * 7 * DAY + HOUR)); }
const f = (o: Intl.DateTimeFormatOptions) => (t: At) => new Date(ms(t)).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", ...o });
export const shortDay = f({ day: "numeric", month: "short" });
export const fullDay = f({ weekday: "short", day: "numeric", month: "short", year: "numeric" });
export const clock = f({ hour: "numeric", minute: "2-digit" });
export const dayTime = f({ day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const monthName = f({ month: "long", year: "numeric" });
/** "4 min ago", "yesterday", "3 Dec". */
export function ago(t: At, now = Date.now()) {
  const d = now - ms(t);
  if (d < 0) return within(t, now);
  if (d < 60_000) return "just now";
  if (d < HOUR) return `${Math.floor(d / 60_000)} min ago`;
  if (dayKey(t) === dayKey(now)) return `${Math.floor(d / HOUR)} h ago`;
  if (dayKey(t) === dayKey(now - DAY)) return `yesterday, ${clock(t)}`;
  return d < 7 * DAY ? `${Math.ceil(d / DAY)} days ago` : shortDay(t);
}
/** "in 3 h", "in 2 days", "2 days late". */
export function within(t: At, now = Date.now()) {
  const d = ms(t) - now, a = Math.abs(d), say = a < HOUR ? `${Math.max(1, Math.round(a / 60_000))} min` : a < 2 * DAY ? `${Math.round(a / HOUR)} h` : `${Math.round(a / DAY)} days`;
  return d >= 0 ? `in ${say}` : `${say} late`;
}
export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
