import "server-only";
// The database answers at most 1,000 rows at a time. This reads on until it has them all (or `most`).
type Q = { range: (a: number, b: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }> };
export async function all<T>(make: () => unknown, most = 50_000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < most; from += 1000) {
    const { data, error } = await (make() as Q).range(from, from + 999);
    if (error) throw new Error(`Couldn't read the records: ${error.message}`);
    out.push(...((data || []) as T[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}
export const per = <T,>(rows: T[], key: (x: T) => string) => { const m = new Map<string, T[]>(); for (const r of rows) { const k = key(r); const l = m.get(k); if (l) l.push(r); else m.set(k, [r]); } return m; };
export const sum = <T,>(rows: T[], f: (x: T) => number) => rows.reduce((n, x) => n + f(x), 0);
