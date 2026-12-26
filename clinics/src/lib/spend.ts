import "server-only";
import { read, update } from "./store";

// What the AI may cost. Every step books its highest possible cost here first, and is refused when the day's share is
// used up. The real cost replaces the booking afterwards. The count lives in storage, so repeating a request can't avoid it.
const M = 1_000_000;
const env = Number(process.env.CLINICS_AI_DAILY_USD);
/** The most all clinics together may cost in one day. About ₹280 at ₹93 to the dollar. */
export const DAILY = Math.round((env > 0 ? env : 3) * M);
type Ledger = { micro: number; steps: number };
const key = () => `ledger/${new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)}`;

function rates(model: string): [number, number] {
  if (/haiku-5/.test(model)) return [0.1, 0.5];
  if (/haiku/.test(model)) return [1, 5];
  if (/sonnet-5/.test(model)) return [2, 10];
  if (/sonnet/.test(model)) return [3, 15];
  if (/opus/.test(model)) return [5, 25];
  return [10, 50];
}
/** Millionths of a dollar. */
export const price = (model: string, input: number, output: number) => { const [i, o] = rates(model); return Math.ceil(input * i + output * o); };

export async function book(most: number): Promise<null | ((cost: number) => Promise<void>)> {
  const k = key();
  let ok = false;
  await update<Ledger>(k, (l) => { ok = l.micro + most <= DAILY; return ok ? { micro: l.micro + most, steps: l.steps + 1 } : null; }, () => ({ micro: 0, steps: 0 }));
  if (!ok) return null;
  return async (cost) => { await update<Ledger>(k, (l) => ({ ...l, micro: Math.max(0, l.micro - most + Math.max(0, cost)) })).catch(() => console.warn("A booking kept its highest cost")); };
}
export async function today() { return (await read<Ledger>(key()))?.data ?? { micro: 0, steps: 0 }; }
/** What AI cost on each of the last days, oldest first. */
export const ledgers = (n: number) => Promise.all(Array.from({ length: n }, (_, i) => new Date(Date.now() + 330 * 60_000 - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10)).map(async (day) => { const l = (await read<Ledger>(`ledger/${day}`))?.data; return { day, micro: l?.micro ?? 0, steps: l?.steps ?? 0 }; }));
