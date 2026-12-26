import { cookies } from "next/headers";
import { admit } from "@/lib/admin";
import { pulse } from "@/lib/admin/pulse";
import { PRACTICE } from "@/lib/practice/flag";
import { openAt } from "@/lib/websites";
import Shell from "@/components/admin/shell";
import "./admin.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Proveo", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await admit();
  const [{ data: me }, jar] = await Promise.all([ctx.admin.from("profiles").select("full_name").eq("id", ctx.user.id).maybeSingle(), cookies()]);
  const live = pulse(ctx).then(
    (p) => ({ badges: p.badges, alerts: p.alerts.map((a) => ({ id: a.id, title: a.title, text: a.text, href: a.href, fresh: a.at > p.seenAt })) }),
    (e) => { console.error("Admin counts", (e as Error).message); return { badges: {}, alerts: [] }; },
  );
  return (
    <Shell me={{ name: me?.full_name || "", email: ctx.user.email || "", level: ctx.level, practice: PRACTICE, second: Boolean(ctx.state.second?.on), front: openAt("/") }} live={live} first={jar.get("adm-side")?.value === "websites" ? "websites" : "interviews"}>
      {children}
    </Shell>
  );
}
