import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { TICKET_CATEGORIES } from "@/lib/admin";
import { MODES, type InterviewMode } from "@/lib/config";
import { NewTicketForm } from "@/components/support-forms";
import { words } from "@/lib/wording";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Help and support · Proveo" };

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ interview?: string }> }) {
  const { interview } = await searchParams;
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/support");

  const [{ data: tickets }, { data: interviews }] = await Promise.all([
    supabase.from("support_tickets").select("id, subject, status, unread_by_user, updated_at").order("updated_at", { ascending: false }).limit(30),
    supabase.from("interviews").select("id, mode, target_role, created_at").order("created_at", { ascending: false }).limit(15),
  ]);

  const line = await words("site.support");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Help &amp; support</h1>
        <p className="text-sm text-muted">{line} Replies appear here.</p>
      </div>

      {tickets && tickets.length > 0 && (
        <div className="card divide-y divide-line !p-0">
          {tickets.map((t) => (
            <Link key={t.id} href={`/support/${t.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-raised">
              <div>
                <p className="text-sm font-medium">
                  {t.unread_by_user && <span className="mr-2 rounded-full bg-brand-dark px-2 py-0.5 text-xs font-bold text-white">NEW REPLY</span>}
                  {t.subject}
                </p>
                <p className="text-xs text-muted">Updated {new Date(t.updated_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
              </div>
              <StatusBadge status={t.status} />
            </Link>
          ))}
        </div>
      )}

      <NewTicketForm
        categories={TICKET_CATEGORIES}
        defaultInterview={interview}
        interviews={(interviews || []).map((i) => ({
          id: i.id,
          label: `${MODES[i.mode as InterviewMode].label} · ${new Date(i.created_at).toLocaleDateString("en-IN")}`,
        }))}
      />
    </div>
  );
}
