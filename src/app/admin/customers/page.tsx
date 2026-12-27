import Link from "next/link";
import { sourceName } from "@/lib/admin/names";
import { admit } from "@/lib/admin";
import { ago } from "@/lib/admin/ist";
import { Down, Filter, None, Page, Pages, Pill, Search, Sheet } from "@/components/admin/ui";

const SIZE = 30;
export default async function People({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; page?: string }> }) {
  const { admin } = await admit(), s = await searchParams, q = (s.q || "").trim().slice(0, 80), show = s.show || "", page = Math.max(1, Number(s.page) || 1), t = q.replace(/[%,()"\\*_]/g, " ").trim(), now = Date.now();
  const { data: members } = await admin.from("org_members").select("user_id"), staff = (members || []).map((m) => m.user_id as string);
  // Someone who paid is found through the payments, because an account doesn't say so itself.
  const { data: paid } = show === "paid" ? await admin.from("payments").select("user_id").eq("status", "paid") : { data: null };
  let list = admin.from("profiles").select("id, email, full_name, target_role, created_at, blocked, credits_audio, credits_video, pass_until, pass_reports, onboarded, signup_source", { count: "exact" }).eq("is_admin", false);
  if (staff.length) list = list.not("id", "in", `(${staff.join(",")})`);
  if (t) list = list.or(`email.ilike.%${t}%,full_name.ilike.%${t}%`);
  if (show === "blocked") list = list.eq("blocked", true);
  if (show === "new") list = list.gte("created_at", new Date(now - 7 * 86_400_000).toISOString());
  if (show === "stopped") list = list.eq("onboarded", false);
  if (paid) list = list.in("id", [...new Set(paid.map((x) => x.user_id as string))].slice(0, 400));
  const { data, count } = await list.order("created_at", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1);
  return (
    <Page title="People" sub="Everyone who practises on Proveo. Employers and admins have their own screens." actions={<Down what="people">Excel</Down>}>
      <div>
        <div className="bar"><Search q={q} place="Name or email" keep={{ show }} /><Filter base="/admin/customers" name="show" now={show} keep={{ q }} of={[["", "Everyone"], ["new", "New this week"], ["paid", "Paid"], ["stopped", "Didn't finish signing up"], ["blocked", "Blocked"]]} /></div>
        <Sheet flat>
          {data?.length ? <table className="tbl stackable"><thead><tr><th>Person</th><th>Preparing for</th><th>Prepaid</th><th>Came from</th><th>Joined</th></tr></thead><tbody>{data.map((p) => { const pass = p.pass_until && Date.parse(p.pass_until) > now && p.pass_reports > 0; return (
            <tr key={p.id}><td><Link href={`/admin/customers/${p.id}`}>{p.full_name || "No name yet"}</Link> {p.blocked && <Pill tone="bad">Blocked</Pill>}<small>{p.email}</small></td><td data-l="Preparing for">{p.target_role || <span className="quiet">Not said</span>}</td><td data-l="Prepaid">{[p.credits_video ? `${p.credits_video} video` : "", p.credits_audio ? `${p.credits_audio} audio` : "", pass ? "Week Pass" : ""].filter(Boolean).join(", ") || <span className="quiet">None</span>}</td><td data-l="Came from">{sourceName(p.signup_source)}</td><td data-l="Joined">{ago(p.created_at, now)}</td></tr>); })}</tbody></table>
            : <None title={q ? `Nobody matches “${q}”` : "Nobody here"}>{q ? "Try a part of the name or email." : "Choose another filter above."}</None>}
          <Pages base="/admin/customers" page={page} size={SIZE} total={count || 0} keep={{ q, show }} />
        </Sheet>
      </div>
    </Page>
  );
}
