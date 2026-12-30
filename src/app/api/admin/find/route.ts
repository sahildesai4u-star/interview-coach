import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { PURPOSE } from "@/lib/admin/refund";
import { ago, inr, shortDay } from "@/lib/admin/ist";
import { handFound } from "@/lib/hand-sites";
import { overview } from "@/lib/websites";

/** One box for everything: people, tickets, payments, employers and sites. */
export async function GET(req: Request) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ groups: [] }, { status: 401 });
  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 80), t = q.replace(/[%,()"\\*_]/g, " ").trim(), low = q.toLowerCase();
  if (t.length < 2) return NextResponse.json({ groups: [] });
  const { admin } = ctx, like = `%${t}%`;
  const [people, tickets, pays, orgs, web] = await Promise.all([
    admin.from("profiles").select("id, full_name, email, created_at").or(`email.ilike.${like},full_name.ilike.${like}`).order("created_at", { ascending: false }).limit(6),
    admin.from("support_tickets").select("id, subject, email, updated_at").or(`subject.ilike.${like},email.ilike.${like}`).order("updated_at", { ascending: false }).limit(5),
    /[0-9_]/.test(q) || q.length > 5 ? admin.from("payments").select("id, amount_inr, purpose, status, created_at").or(`provider_payment_id.ilike.${like},provider_order_id.ilike.${like}`).limit(5) : Promise.resolve({ data: [] as { id: string; amount_inr: number; purpose: string; status: string; created_at: string }[] }),
    admin.from("organizations").select("id, name, plan, status").ilike("name", like).limit(5),
    overview(),
  ]);
  const sites = "error" in web ? [] : web.sites.filter((s) => [s.name, s.address, s.domain?.name ?? "", s.owner.email, s.owner.phone, s.owner.name, s.owner.area].join(" ").toLowerCase().includes(low)).slice(0, 6);
  const groups = [
    { title: "People", hits: (people.data || []).map((p) => ({ href: `/admin/customers/${p.id}`, label: p.full_name || p.email || "No name yet", more: p.email })) },
    { title: "Sites", hits: [...sites.map((s) => ({ href: `/admin/websites/${s.id}`, label: s.name, more: s.label })), ...handFound(low).slice(0, 3).map((s) => ({ href: `/admin/websites/sites?q=${encodeURIComponent(s.name)}`, label: s.name, more: s.label }))] },
    { title: "Tickets", hits: (tickets.data || []).map((x) => ({ href: `/admin/tickets/${x.id}`, label: x.subject, more: ago(x.updated_at) })) },
    { title: "Payments", hits: (pays.data || []).map((p) => ({ href: `/admin/payments?q=${p.id}`, label: `${inr(p.amount_inr)}, ${PURPOSE[p.purpose] || p.purpose}`, more: `${p.status}, ${shortDay(p.created_at)}` })) },
    { title: "Employers", hits: (orgs.data || []).map((o) => ({ href: `/admin/employers/orgs/${o.id}`, label: o.name, more: o.status })) },
  ].filter((g) => g.hits.length);
  return NextResponse.json({ groups }, { headers: { "Cache-Control": "no-store" } });
}
