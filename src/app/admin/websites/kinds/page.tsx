import Link from "next/link";
import { admit } from "@/lib/admin";
import { openAt, overview } from "@/lib/websites";
import { Toggle } from "@/components/admin/act";
import { None, Page, Sheet } from "@/components/admin/ui";
import { Away } from "@/components/admin/web-bits";

export default async function Kinds() {
  const { level } = await admit(), o = await overview();
  if ("error" in o) return <Away title="Kinds of business" why={o.error} />;
  // The same words typed with other capitals or an "s" at the end count as one.
  const said = new Map<string, { words: string; sites: number; names: number }>(), add = (w: string, k: "sites" | "names") => { const key = w.trim().toLowerCase().replace(/\s+/g, " ").replace(/s$/, ""); if (!key) return; const x = said.get(key) ?? { words: w.trim(), sites: 0, names: 0 }; x[k]++; said.set(key, x); };
  o.sites.forEach((s) => s.other && add(s.other, "sites")); o.interest.forEach((x) => x.other && add(x.other, "names"));
  const typed = [...said.values()].sort((a, b) => b.sites + b.names - a.sites - a.names);
  return (
    <Page title="Kinds of business" sub="Each kind has its own page, designs, words and checks. Switch one off, and people of that kind can leave their name but not start a site. Sites that exist stay as they are.">
      <Sheet flat title="What Proveo builds for">{o.trades.map((t) => { const sites = o.sites.filter((s) => s.trade === t.id), names = o.interest.filter((x) => x.trade === t.id).length; return (
        <div key={t.id} className="sw kind">
          <div><b>{t.label}</b>
            <p>{t.id === "other" ? "They write what they do" : t.kinds.join(", ")}. {t.designs} designs. Visitors can ask for: {t.asks[0]?.toLowerCase() + t.asks.slice(1)}.</p>
            <p className="nums"><Link className="link" href={`/admin/websites/sites?run=${t.id}`}>{sites.length} site{sites.length === 1 ? "" : "s"}</Link>, {sites.filter((s) => s.open).length} open, <Link className="link" href={`/admin/websites/interest?run=${t.id}`}>{names} on the interest list</Link></p>
            <details><summary>What to check before one opens</summary><ul>{t.checks.map((c) => <li key={c}>{c}</li>)}</ul></details></div>
          <Toggle on={t.on} act="web.kind" data={{ id: t.id }} label={`${t.label} can start a site`} disabled={level !== "super"} ask={{ title: `Stop new sites for “${t.label}”?`, points: ["They can still leave their name", `${sites.length} site${sites.length === 1 ? "" : "s"} of this kind stay as they are`], yes: "Switch it off" }} />
        </div>); })}</Sheet>
      <Sheet flat title="What people wrote under “Something else”" sub="The most wanted come first. This is where the next kind comes from.">{typed.length ? <table className="tbl"><thead><tr><th>In their words</th><th className="r">Sites</th><th className="r">Interest list</th></tr></thead><tbody>{typed.map((x) => <tr key={x.words}><td><b>{x.words}</b></td><td className="r">{x.sites || ""}</td><td className="r">{x.names || ""}</td></tr>)}</tbody></table> : <None title="Nobody has picked “Something else” yet" />}</Sheet>
      <p className="quiet small"><a className="link" href={openAt("/")} target="_blank" rel="noopener noreferrer">Open the front page</a> to see how each kind looks to visitors.</p>
    </Page>
  );
}
