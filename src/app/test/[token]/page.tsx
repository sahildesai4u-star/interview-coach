import type { Metadata } from "next";
import Link from "next/link";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminUser } from "@/lib/admin";
import { APT_MINUTES, publicAptitude } from "@/lib/assessments/aptitude-bank";
import type { EnglishItem } from "@/lib/assessments/english-content";
import AssessmentResult, { type AssessmentResultData } from "@/components/assessment-result";
import BeginTest from "./begin";
import EnglishRunner from "./english-runner";
import AptitudeRunner from "./aptitude-runner";
import TypingRunner from "./typing-runner";
import type { TypingItems } from "@/lib/assessments/typing";
import CallRunner from "./call-runner";
import { CALL_MINUTES, publicCall, readAnswers, type CallItems } from "@/lib/assessments/call-scenarios";

const KIND_LABEL: Record<string, string> = { english: "Spoken English test", typing: "Typing test", aptitude: "Aptitude test", call: "Customer call test" };

export const metadata: Metadata = { title: "Online test · Proveo", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function Message({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="card space-y-3 text-center">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-muted">{body}</p>
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  );
}

const maskEmail = (email: string | null) => {
  if (!email) return "the invited email address";
  const [u, d] = email.split("@");
  return `${u.slice(0, 1)}${"*".repeat(Math.max(2, Math.min(6, u.length - 1)))}@${d}`;
};

// One page for every test: the employer's personal link, and a candidate's own English test.
export default async function TestPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f]{64}$/.test(token)) return <Message title="This link isn't valid" body="Please check the link in your email, or ask the sender for a new one." />;
  const admin = createAdminClient();
  const { data: a } = await admin.from("assessments").select("*").eq("token", token).maybeSingle();
  if (!a) return <Message title="This link isn't valid" body="Please check the link in your email, or ask the sender for a new one." />;

  const { user } = await getUser();
  const isEmployer = a.source === "employer";
  const { data: org } = a.org_id ? await admin.from("organizations").select("name").eq("id", a.org_id).maybeSingle() : { data: null };
  const kindLabel = KIND_LABEL[a.kind] || "Online test";
  const typingItems = a.kind === "typing" ? (a.items as TypingItems) : null;

  if (!user) {
    return (
      <Message
        title={kindLabel}
        body={isEmployer ? `${org?.name || "An employer"} has asked you to take this short test. Sign in with ${maskEmail(a.email)} to start. It's free.` : "Sign in to take your test."}
        action={<Link href={`/login?next=${encodeURIComponent(`/test/${token}`)}`} className="btn-primary">Sign in to start</Link>}
      />
    );
  }
  if (await isAdminUser(user.id)) return <Message title={kindLabel} body="Admin accounts can't take tests." />;

  const mine = a.user_id ? a.user_id === user.id : (a.email || "").toLowerCase() === (user.email || "").toLowerCase();
  if (!mine) {
    return (
      <Message
        title="This test was sent to someone else"
        body={`It was sent to ${maskEmail(a.email)}. Please sign out and sign in with that email.`}
        action={<form action="/auth/signout" method="post"><button className="btn-ghost">Sign out</button></form>}
      />
    );
  }

  // Several tests sent in one email share a bundle: show where this one sits and link to the next.
  let bundle: { pos: number; total: number; nextHref: string | null } | null = null;
  if (a.bundle_id) {
    const { data: sibs } = await admin.from("assessments").select("token, kind, status, expires_at").eq("bundle_id", a.bundle_id).order("created_at", { ascending: true });
    const list = sibs || [];
    const next = list.find((s) => s.token !== token && s.status !== "completed" && new Date(s.expires_at) > new Date());
    bundle = { pos: list.findIndex((s) => s.token === token) + 1, total: list.length, nextHref: next ? `/test/${next.token}` : null };
  }
  const nextLink = bundle?.nextHref ? <Link href={bundle.nextHref} className="btn-primary">Start the next test</Link> : undefined;

  if (a.status === "completed") {
    if (!isEmployer && a.result) {
      return (
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="card space-y-4">
            <h1 className="text-2xl font-bold">{a.kind === "typing" ? "Your typing test result" : a.kind === "call" ? "Your call test result" : "Your English test result"}</h1>
            <AssessmentResult result={a.result as AssessmentResultData} />
          </div>
          <Link href="/tests" className="btn-ghost">Back to tests</Link>
        </div>
      );
    }
    if (nextLink) return <Message title="Thank you, this test is submitted" body={`${org?.name || "The employer"} has asked for one more test.`} action={nextLink} />;
    return <Message title="Thank you, your test is submitted" body={`${org?.name || "The employer"} will review your result and be in touch about next steps. Good luck!`} action={<Link href="/" className="btn-ghost">Go to Proveo</Link>} />;
  }
  if (new Date(a.expires_at) < new Date()) {
    return <Message title="This test link has expired" body={isEmployer ? `Please contact ${org?.name || "the employer"} and ask them to send a new one.` : "Please start a new test from the Tests page."} />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-3xl font-bold sm:text-[2.1rem]">{kindLabel}</h1>
        {isEmployer && <p className="mt-1 text-muted">Requested by {org?.name || "an employer"}.{bundle && bundle.total > 1 ? ` Test ${bundle.pos} of ${bundle.total}.` : ""}</p>}
      </div>
      {a.status === "in_progress" ? (
        a.kind === "call" ? (
          <CallRunner
            token={token}
            calls={publicCall(a.items as CallItems)}
            progress={(() => {
              const ans = readAnswers(a.answers);
              return { availability: Boolean(ans.availability), calls: (ans.calls || []).map((c) => ({ turns: c.turns, ended: Boolean(c.ended) })) };
            })()}
            minutes={CALL_MINUTES}
            startedAt={a.started_at}
            self={!isEmployer}
            nextHref={bundle?.nextHref}
          />
        ) : a.kind === "english" ? (
          <EnglishRunner token={token} items={a.items as EnglishItem[]} nextHref={bundle?.nextHref} />
        ) : typingItems ? (
          <TypingRunner token={token} text={typingItems.text} minutes={typingItems.minutes} startedAt={a.started_at} self={!isEmployer} nextHref={bundle?.nextHref} />
        ) : (
          <AptitudeRunner token={token} questions={publicAptitude(a.items as string[])} minutes={APT_MINUTES} startedAt={a.started_at} nextHref={bundle?.nextHref} />
        )
      ) : (
        <BeginTest token={token} needsConsent={isEmployer} orgName={org?.name || null} kind={a.kind} minutes={typingItems ? typingItems.minutes : a.kind === "call" ? CALL_MINUTES : APT_MINUTES} />
      )}
    </div>
  );
}
