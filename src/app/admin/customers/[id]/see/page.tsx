import { notFound } from "next/navigation";
import { admit } from "@/lib/admin";
import HomeView from "@/app/dashboard/home-view";
import { Page, Say } from "@/components/admin/ui";
import { SeeButton } from "@/components/admin/pay-bits";

/** A person's own home page, look only. It opens for half an hour after the reason was written down. */
export default async function See({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await admit(), { admin } = ctx, { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ data: p }, { data: asked }] = await Promise.all([admin.from("profiles").select("id, full_name, email").eq("id", id).maybeSingle(), admin.from("admin_actions").select("created_at").eq("action", "seen_as").eq("target_user", id).eq("admin_id", ctx.user.id).gte("created_at", new Date(Date.now() - 30 * 60_000).toISOString()).limit(1)]);
  if (!p) notFound();
  const who = p.full_name || p.email || "this person";
  if (!asked?.length) return <Page back={[`/admin/customers/${id}`, who]} title="See what they see" sub="Write why first. The change log keeps it."><div className="acts"><SeeButton id={id} who={who} /></div></Page>;
  return (
    <Page back={[`/admin/customers/${id}`, who]} title={`What ${who} sees`}>
      <Say tone="wait"><b>Look only.</b> This is their home page right now. Nothing on it can be pressed, and the change log says that you looked.</Say>
      <div className="seen" inert><HomeView db={admin} user={{ id: p.id, email: p.email }} seen /></div>
    </Page>
  );
}
