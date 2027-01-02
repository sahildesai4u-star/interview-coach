/** A long text before and after, cut so that the first word that differs is always in view. */
export function around(was: string, now: string, max = 110): [string, string] {
  let i = 0; while (i < was.length && i < now.length && was[i] === now[i]) i++;
  const long = Math.max(was.length, now.length) > max, from = long && was && now && i > max / 2 ? was.lastIndexOf(" ", i - 30) + 1 : 0;
  const cut = (s: string) => { const x = s.slice(from); return `${from ? "…" : ""}${x.length > max ? `${x.slice(0, max - 2)}…` : x}`; };
  return [was && cut(was), now && cut(now)];
}
