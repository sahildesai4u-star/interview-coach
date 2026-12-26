"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reportProblem } from "@/lib/client/report-problem";

const RECHECK_MS = 12_000; // slower than the server's limit of 6 tries a minute
const MAX_RECHECKS = 20; // about four minutes: longer than one scoring attempt can take

/**
 * Scores (or submits) an interview whose answers are all saved. It never saves an answer again, so a failed or
 * interrupted try can always be repeated. If scoring is already running, for example after a refresh, it waits for it.
 */
export default function FinishPanel({
  interviewId,
  sponsored = null,
  detail,
  autoStart,
  onBack,
  backLabel,
}: {
  interviewId: string;
  sponsored?: { orgName: string; doneUrl: string } | null;
  /** What is being reviewed, e.g. "your answers and voice". */
  detail: string;
  /** True right after the last answer; false when someone comes back to an interview that was never scored. */
  autoStart: boolean;
  onBack?: () => void;
  backLabel?: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "working" | "failed">(autoStart ? "working" : "idle");
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState("");
  const alive = useRef(true);
  const running = useRef(false);

  const finish = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setState("working");
    setError("");
    let message = "We couldn't reach the site. Check your connection and try again.";
    for (let i = 0; i <= MAX_RECHECKS && alive.current; i++) {
      const res = await fetch(`/api/interview/${interviewId}/finish`, { method: "POST" }).catch(() => null);
      if (!alive.current) break;
      if (res?.ok) {
        router.push(sponsored ? sponsored.doneUrl : `/results/${interviewId}`);
        return;
      }
      if (!res || res.status === 504) {
        reportProblem(interviewId, "no_response");
        if (res) message = "Scoring took too long. Your answers are saved, so please try again.";
        break;
      }
      if (res.status !== 409) {
        message = (await res.json().catch(() => ({}))).error || (sponsored ? "Couldn't submit your interview. Please try again." : "Couldn't score your interview. Please try again.");
        break;
      }
      // 409: another try is still being scored. Wait for that one.
      setSlow(true);
      message = "Scoring is taking longer than usual. Your answers are saved, so please try again in a few minutes.";
      await new Promise((r) => setTimeout(r, RECHECK_MS));
    }
    running.current = false;
    if (!alive.current) return;
    setSlow(false);
    setError(message);
    setState("failed");
  }, [interviewId, router, sponsored]);

  const started = useRef(false);
  useEffect(() => {
    alive.current = true;
    if (autoStart && !started.current) {
      started.current = true;
      void finish();
    }
    return () => {
      alive.current = false;
    };
  }, [autoStart, finish]);

  if (state === "working") {
    return (
      <div className="card mx-auto max-w-xl text-center" role="status">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-brand/20 border-t-brand" aria-hidden="true" />
        <h2 className="font-serif text-xl font-bold">{sponsored ? "Submitting your interview…" : "Scoring your interview…"}</h2>
        <p className="mt-1 text-sm text-muted">
          {slow
            ? "Still working on it. Your answers are saved. Please keep this page open."
            : sponsored
              ? `Sending your answers to ${sponsored.orgName}. Please keep this page open for 30 to 60 seconds.`
              : `Reviewing ${detail}. This takes 30 to 60 seconds.`}
        </p>
      </div>
    );
  }

  return (
    <div className="card mx-auto max-w-xl text-center">
      <h1 className="text-2xl font-bold">{state === "failed" ? "Your answers are safe" : "All your answers are saved"}</h1>
      {state === "failed" ? (
        <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>
      ) : (
        <p className="mt-2 text-sm text-muted">{sponsored ? `One step left: send your interview to ${sponsored.orgName}.` : "One step left: get your score."}</p>
      )}
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button type="button" className="btn-primary" onClick={() => void finish()}>{state === "failed" ? "Try again" : sponsored ? "Submit my interview" : "Get my score"}</button>
        {onBack && <button type="button" className="btn-ghost" onClick={onBack}>{backLabel}</button>}
      </div>
      {state === "failed" && !sponsored && <p className="mt-4 text-sm text-muted">You can also come back later from your <Link href="/dashboard" className="font-semibold text-brand underline underline-offset-4">dashboard</Link>.</p>}
    </div>
  );
}
