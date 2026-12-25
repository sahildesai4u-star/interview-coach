import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

type Row = { source: string; visits: number; views: number; signups: number; payers: number; revenue: number };

export default async function TrafficPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const ctx = await requireAdmin();
  if (!ctx) notFound();
  const { admin } = ctx;
  const days = [7, 30, 90].includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 30;
  const since = new Date(Date.now() - days * 86400000).toISOString();

  const [{ data: views }, { data: signups }, { data: pays }, { data: guests }] = await Promise.all([
    admin.from("page_views").select("created_at, path, landing, source, device").gte("created_at", since).order("created_at", { ascending: false }).limit(50000),
    admin.from("profiles").select("id, signup_source, created_at").gte("created_at", since).eq("is_admin", false),
    admin.from("payments").select("user_id, amount_inr").eq("status", "paid").gte("created_at", since),
    admin.from("guest_tries").select("role, score, user_id").gte("created_at", since).limit(50000),
  ]);

  // One table holds both kinds of free try: two written questions, and Gussa Test calls ("call:<customer>:<language>").
  const tries = (guests || []).filter((t) => !String(t.role).startsWith("call:"));
  const calls = (guests || []).filter((t) => String(t.role).startsWith("call:"));
  const finished = calls.filter((t) => t.score !== null);
  const pv = views || [];
  const sourceOf = new Map((signups || []).map((p) => [p.id, p.signup_source || "unknown"]));
  const rows = new Map<string, Row>();
  const row = (s: string) => rows.get(s) || (rows.set(s, { source: s, visits: 0, views: 0, signups: 0, payers: 0, revenue: 0 }), rows.get(s)!);
  for (const v of pv) { const r = row(v.source); r.views += 1; if (v.landing) r.visits += 1; }
  for (const p of signups || []) row(p.signup_source || "unknown").signups += 1;
  const payers = new Map<string, number>();
  for (const p of pays || []) if (sourceOf.has(p.user_id)) payers.set(p.user_id, (payers.get(p.user_id) || 0) + p.amount_inr);
  for (const [uid, amt] of payers) { const r = row(sourceOf.get(uid)!); r.payers += 1; r.revenue += amt; }
  const table = [...rows.values()].sort((a, b) => b.visits - a.visits || b.signups - a.signups);

  const visits = pv.filter((v) => v.landing).length;
  const mobile = pv.filter((v) => v.landing && v.device === "mobile").length;
  const totalSignups = (signups || []).length;
  const tryCount = tries.length;
  const triedThenSigned = tries.filter((t) => t.user_id).length;
  const avgTry = tryCount ? Math.round(tries.reduce((a, t) => a + (t.score || 0), 0) / tryCount) : 0;

  const landingPages = new Map<string, number>();
  for (const v of pv) if (v.landing) landingPages.set(v.path, (landingPages.get(v.path) || 0) + 1);
  const topPages = [...landingPages.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);

  const span = Math.min(days, 30);
  const daily = Array.from({ length: span }, (_, i) => {
    const d = new Date(Date.now() - (span - 1 - i) * 86400000).toISOString().slice(0, 10);
    return { d, n: pv.filter((v) => v.landing && v.created_at.slice(0, 10) === d).length };
  });
  const peak = Math.max(1, ...daily.map((x) => x.n));
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");
  const tab = (d: number) => `rounded-full px-3 py-1 text-xs font-semibold ${d === days ? "bg-ink text-white" : "text-muted hover:text-ink"}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold">Traffic</h2>
          <p className="text-sm text-muted">Where visitors and sign-ups come from. No cookies; a visit is one browser tab session.</p>
        </div>
        <div className="flex gap-1 rounded-full border border-line bg-white p-1">
          {[7, 30, 90].map((d) => <a key={d} href={`/admin/traffic?days=${d}`} className={tab(d)}>{d} days</a>)}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[["Visits", visits, `${pv.length} page views`], ["Sign-ups", totalSignups, `${pct(totalSignups, visits)} of visits`], ["Paying customers", payers.size, `₹${[...payers.values()].reduce((a, b) => a + b, 0).toLocaleString("en-IN")}`], ["On mobile", pct(mobile, visits), `${mobile} visits`]].map(([l, v, s]) => (
          <div key={String(l)} className="rounded-[14px] border border-line bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold text-muted">{l}</p>
            <p className="mt-2 text-3xl font-bold">{v}</p>
            <p className="mt-1 text-xs text-muted">{s}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 className="font-serif text-lg font-bold">Funnel</h3>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[["Visits", visits, ""], ["Tried 2 questions", tryCount, `${pct(tryCount, visits)} of visits · avg score ${avgTry || "–"}`], ["Signed up after a try", triedThenSigned, `${pct(triedThenSigned, tryCount)} of tries`], ["Paying customers", payers.size, `${pct(payers.size, totalSignups)} of sign-ups`]].map(([l, v, s2]) => (
            <div key={String(l)} className="rounded-[10px] bg-surface p-4">
              <p className="text-xs font-semibold text-muted">{l}</p>
              <p className="mt-1 text-2xl font-bold">{v}</p>
              {s2 && <p className="mt-1 text-xs text-muted">{s2}</p>}
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3 className="font-serif text-lg font-bold">The Gussa Test</h3>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[["Calls picked up", calls.length, `${pct(calls.length, visits)} of visits`], ["Stayed to the score", finished.length, `${pct(finished.length, calls.length)} of calls`], ["Average score", finished.length ? Math.round(finished.reduce((a, t) => a + (t.score || 0), 0) / finished.length) : "–", "out of 100"], ["From a friend's challenge", calls.filter((t) => String(t.role).endsWith(":challenge")).length, "opened a shared link and played"]].map(([l, v, s2]) => (
            <div key={String(l)} className="rounded-[10px] bg-surface p-4">
              <p className="text-xs font-semibold text-muted">{l}</p>
              <p className="mt-1 text-2xl font-bold">{v}</p>
              <p className="mt-1 text-xs text-muted">{s2}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3 className="font-serif text-lg font-bold">Visits per day</h3>
        <div className="mt-5 flex h-32 items-end gap-1">
          {daily.map((x) => (
            <div key={x.d} title={`${x.d}: ${x.n}`} className="flex-1 rounded-t bg-ink" style={{ height: `${Math.max(x.n ? 5 : 2, (x.n / peak) * 100)}%`, opacity: x.n ? 1 : 0.25 }} />
          ))}
        </div>
      </div>

      <div className="relative overflow-x-auto rounded-[14px] border border-line bg-white shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-deep/60 text-xs text-muted">
              <th className="px-5 py-3">Source</th><th className="px-3 py-3">Visits</th><th className="px-3 py-3">Page views</th><th className="px-3 py-3">Sign-ups</th><th className="px-3 py-3">Sign-up rate</th><th className="px-3 py-3">Paying</th><th className="px-5 py-3">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {table.length === 0 && <tr><td colSpan={7} className="px-5 py-6 text-center text-muted">No visits recorded yet.</td></tr>}
            {table.map((r) => (
              <tr key={r.source} className="border-b border-line last:border-0">
                <td className="px-5 py-3 font-semibold">{r.source}</td>
                <td className="px-3 py-3">{r.visits}</td>
                <td className="px-3 py-3">{r.views}</td>
                <td className="px-3 py-3">{r.signups}</td>
                <td className="px-3 py-3">{pct(r.signups, r.visits)}</td>
                <td className="px-3 py-3">{r.payers}</td>
                <td className="px-5 py-3">₹{r.revenue.toLocaleString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3 className="font-serif text-lg font-bold">Top landing pages</h3>
        <ul className="mt-3 divide-y divide-line text-sm">
          {topPages.length === 0 && <li className="py-2 text-muted">Nothing yet.</li>}
          {topPages.map(([p, n]) => <li key={p} className="flex justify-between py-2"><span className="truncate">{p}</span><b>{n}</b></li>)}
        </ul>
      </div>
      <p className="text-xs text-muted">Sign-up source is saved when someone signs up within two days of their first visit on the same browser. Accounts that existed before 3 Dec show as &ldquo;unknown&rdquo;. Tag your links with ?utm_source=… (for example utm_source=whatsapp) to see each channel separately.</p>
    </div>
  );
}
