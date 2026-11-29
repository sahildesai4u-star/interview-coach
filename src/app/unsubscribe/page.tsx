import type { Metadata } from "next";
import { validUnsubToken } from "@/lib/nudges";

export const metadata: Metadata = { title: "Unsubscribe · Interviewly", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ u?: string; t?: string; done?: string }> }) {
  const { u = "", t = "", done } = await searchParams;
  const valid = /^[0-9a-f-]{36}$/.test(u) && validUnsubToken(u, t);
  return (
    <div className="mx-auto max-w-xl">
      <div className="card space-y-3 text-center">
        {done ? (
          <>
            <h1 className="font-serif text-2xl font-semibold">You&apos;re unsubscribed</h1>
            <p className="text-muted">We won&apos;t send you reminder emails about your interview feedback again. You&apos;ll still get emails you need, like sign-in links.</p>
          </>
        ) : valid ? (
          <>
            <h1 className="font-serif text-2xl font-semibold">Stop reminder emails?</h1>
            <p className="text-muted">We&apos;ll stop emailing you reminders about your interview feedback.</p>
            <form action="/api/unsubscribe" method="post">
              <input type="hidden" name="u" value={u} />
              <input type="hidden" name="t" value={t} />
              <button className="btn-primary">Unsubscribe</button>
            </form>
          </>
        ) : (
          <>
            <h1 className="font-serif text-2xl font-semibold">This link isn&apos;t valid</h1>
            <p className="text-muted">Please use the unsubscribe link in the latest email we sent you.</p>
          </>
        )}
      </div>
    </div>
  );
}
