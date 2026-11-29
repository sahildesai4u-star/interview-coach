import type { Metadata } from "next";
import Link from "next/link";
import { getUser } from "@/lib/supabase/server";
import { loadInvite, maskEmail } from "@/lib/sponsored";
import { isAdminUser } from "@/lib/admin";
import { serverTranscribeEnabled } from "@/lib/transcribe";
import { CameraArt, ShieldArt } from "@/components/art";
import AcceptInvite from "./accept";

export const metadata: Metadata = { title: "Interview invitation · Interviewly", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-2xl space-y-5">{children}</div>;
}

function Message({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <Shell>
      <div className="card space-y-3 text-center">
        <h1 className="font-serif text-2xl font-semibold">{title}</h1>
        <p className="text-muted">{body}</p>
        {action && <div className="pt-2">{action}</div>}
      </div>
    </Shell>
  );
}

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const b = await loadInvite(token);
  if (!b) return <Message title="This link isn't valid" body="Please check the link in your email, or ask the employer to send a new one." />;

  const { invite, role, org, interview } = b;
  const { user } = await getUser();

  if (interview?.status === "completed") {
    return (
      <Message
        title="Thank you, your interview is submitted"
        body={`${org.name} will review your answers and contact you about next steps. Good luck!`}
        action={<Link href="/" className="btn-ghost">Go to Interviewly</Link>}
      />
    );
  }
  if (!interview && new Date(invite.expires_at) < new Date()) {
    return (
      <Message
        title="This invitation has expired"
        body={`The link was valid until ${new Date(invite.expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}. If you'd still like to interview, please contact ${org.name} and ask them to send a new invitation.`}
      />
    );
  }
  if (org.status !== "active") return <Message title="Interviews are paused" body={`${org.name} isn't running interviews right now. Please contact them.`} />;

  const videoMode = (invite.mode || role.interview_mode) === "video";
  const signedIn = Boolean(user);
  const emailOk = signedIn && (user!.email || "").toLowerCase() === (invite.email || "").toLowerCase();
  const isAdmin = signedIn ? await isAdminUser(user!.id) : false;

  return (
    <Shell>
      <section className="relative overflow-hidden rounded-[28px] border border-line bg-deep p-7">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand/25 blur-3xl" />
        <div className="relative grid gap-6 sm:grid-cols-[1fr_160px] sm:items-center">
          <div>
            <p className="text-sm text-brand">Interview invitation</p>
            <h1 className="mt-1 font-serif text-3xl font-semibold leading-tight">{role.title}</h1>
            <p className="mt-2 text-muted">at <b className="text-ink">{org.name}</b></p>
            <p className="mt-4 text-sm text-muted">
              {videoMode ? "Online video interview" : "Online audio interview"} · about 11 questions · up to 3 minutes per answer · about 25–35 minutes
            </p>
          </div>
          <div className="hidden aspect-[3/2] sm:block"><CameraArt /></div>
        </div>
      </section>

      <section className="card space-y-3">
        <div className="flex items-center gap-3">
          <span className="h-9 w-12 shrink-0"><ShieldArt /></span>
          <h2 className="font-semibold">Before you start: how your interview is used</h2>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
          <li><b className="text-ink">{org.name}</b> uses AI to review your CV and your interview answers for this role.</li>
          <li>Your spoken answers are turned into text. {org.name} sees your answers, scores for answer quality, role knowledge and communication, and a short summary.</li>
          <li>{videoMode ? "Your camera video stays on your device and is never uploaded or sent to the employer." : "Your voice recording is never sent to the employer."} {serverTranscribeEnabled() ? "Your voice is turned into text on your device; only if that fails for an answer is that one answer's audio sent securely to a speech-to-text provider, then discarded." : "Your voice stays on your device and is never uploaded."} Body language and appearance are not scored.</li>
          <li>The AI helps {org.name} review interviews; their recruiters make every decision.</li>
          <li>This invitation is for you only, can be used once, and is valid until {new Date(invite.expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}.</li>
        </ul>
        <p className="text-xs text-muted">
          Questions about your data? See our <Link href="/privacy" className="text-brand">privacy policy</Link> or contact {org.name}.
        </p>
      </section>

      {interview && interview.status === "in_progress" ? (
        emailOk ? (
          <div className="card flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">Your interview has started. Continue where you left off.</p>
            <Link href={`/interview/${interview.id}`} className="btn-primary">Continue interview</Link>
          </div>
        ) : (
          <SignInBox token={token} email={invite.email} signedIn={signedIn} />
        )
      ) : isAdmin ? (
        <p className="card text-sm text-muted">You&apos;re signed in as an admin. Admin accounts can&apos;t take interviews; this is a preview of what the candidate sees.</p>
      ) : emailOk ? (
        <AcceptInvite token={token} videoMode={videoMode} orgName={org.name} />
      ) : (
        <SignInBox token={token} email={invite.email} signedIn={signedIn} />
      )}
    </Shell>
  );
}

function SignInBox({ token, email, signedIn }: { token: string; email: string | null; signedIn: boolean }) {
  return (
    <div className="card space-y-3">
      <p className="text-sm">
        {signedIn
          ? <>This invitation was sent to <b>{maskEmail(email)}</b>. Please sign out and sign in with that email.</>
          : <>Sign in with <b>{maskEmail(email)}</b> to start. It&apos;s free, and you don&apos;t need to upload anything.</>}
      </p>
      {signedIn ? (
        <form action="/auth/signout" method="post"><button className="btn-ghost">Sign out</button></form>
      ) : (
        <Link href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`} className="btn-primary">Sign in to start</Link>
      )}
    </div>
  );
}
