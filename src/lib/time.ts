import type { Slot } from "./types.ts";
// On its own, because every site needs it in the browser, and nothing else of the rules.
export const showPhone = (p: string) => (/^\+91\d{10}$/.test(p) ? `${p.slice(3, 8)} ${p.slice(8)}` : p);
export const minutes = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
/** Day of the week and minute of the day in India. */
export function india(now: number) { const d = new Date(now + 330 * 60_000); return { day: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes(), iso: d.toISOString().slice(0, 10) }; }
export type OpenState = { open: true; until: string } | { open: false; day: number; inDays: number; at: string } | { open: false; day: null };
export function openState(hours: Slot[][], now: number): OpenState {
  const { day, min } = india(now);
  const on = hours[day]?.find(([a, b]) => min >= minutes(a) && min < minutes(b));
  if (on) return { open: true, until: on[1] };
  for (let i = 0; i < 8; i++) { const d = (day + i) % 7; const s = hours[d]?.find(([a]) => i > 0 || minutes(a) > min); if (s) return { open: false, day: d, inDays: i, at: s[0] }; }
  return { open: false, day: null };
}
