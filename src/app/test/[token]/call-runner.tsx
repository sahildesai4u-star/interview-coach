"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LiveTranscriber, speak, speechSupported, stopSpeaking } from "@/lib/client/speech";
import AssessmentResult, { type AssessmentResultData } from "@/components/assessment-result";
import { LANGUAGE_OPTIONS, SHIFT_OPTIONS, type Availability, type CallTurn } from "@/lib/assessments/call-shared";

type PublicCall = { id: string; company: string; kind: "support" | "sales"; brief: string[]; opening: string };
type Progress = { availability: boolean; calls: { turns: CallTurn[]; ended: boolean }[] };
type Phase = "brief" | "customer" | "ready" | "recording" | "review" | "typing" | "sending" | "ended";

const ANSWER_SECONDS = 60;

// Customer call test: a short availability form, then two calls with an AI customer. The candidate speaks
// (the browser turns speech into text), the customer answers out loud, and every line is saved on the server.
export default function CallRunner({ token, calls, progress, minutes, startedAt, self, nextHref }: { token: string; calls: PublicCall[]; progress: Progress; minutes: number; startedAt: string | null; self: boolean; nextHref?: string | null }) {
  const [step, setStep] = useState<"availability" | "calls">(progress.availability ? "calls" : "availability");
  const firstOpen = progress.calls.findIndex((c, i) => i < calls.length && !c?.ended);
  const [idx, setIdx] = useState(() => (progress.calls.length === 0 ? 0 : firstOpen === -1 ? Math.min(progress.calls.length, calls.length - 1) : firstOpen));
  const [turns, setTurns] = useState<CallTurn[]>(() => progress.calls[idx]?.turns || []);
  const [phase, setPhase] = useState<Phase>(() => (progress.calls[idx]?.ended ? "ended" : progress.calls[idx]?.turns?.length ? "ready" : "brief"));
  const [live, setLive] = useState("");
  const [typedText, setTypedText] = useState("");
  const [left, setLeft] = useState(minutes * 60);
  const [answerLeft, setAnswerLeft] = useState(ANSWER_SECONDS);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ result: AssessmentResultData | null } | null>(null);
  const [form, setForm] = useState<Availability>({ night: "", rotational: "", joining: "", location: "", pay: null, languages: [] });
  const [saving, setSaving] = useState(false);
  const tr = useRef<LiveTranscriber | null>(null);
  const sent = useRef(false);
  const scroller = useRef<HTMLDivElement>(null);
  const canSpeak = typeof window === "undefined" ? true : speechSupported();
  const call = calls[idx];
  const allEnded = idx === calls.length - 1 && phase === "ended";

  useEffect(() => () => { stopSpeaking(); void tr.current?.stop(); }, []);

  // Whole-test timer, from when the test started (it survives a refresh). At zero the test submits itself.
  useEffect(() => {
    const end = (startedAt ? new Date(startedAt).getTime() : Date.now()) + minutes * 60000;
    const tick = () => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [minutes, startedAt]);
  useEffect(() => {
    if (left <= 0 && !sent.current && !done) void submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  // Each spoken answer is capped at a minute, like a real call where long silences or monologues lose the customer.
  useEffect(() => {
    if (phase !== "recording") return;
    setAnswerLeft(ANSWER_SECONDS);
    const t = setInterval(() => setAnswerLeft((n) => n - 1), 1000);
    return () => clearInterval(t);
  }, [phase]);
  useEffect(() => {
    if (phase === "recording" && answerLeft <= 0) void stopRecording();
  }, [answerLeft, phase]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [turns, live]);

  async function post(payload: Record<string, unknown>) {
    const res = await fetch(`/api/assessments/${token}/call`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, json };
  }

  async function saveAvailability() {
    setSaving(true);
    setError("");
    const { ok, json } = await post({ action: "availability", availability: form });
    setSaving(false);
    if (!ok) return setError(json.error || "Couldn't save. Please try again.");
    setStep("calls");
  }

  function customerSays(text: string, then: Phase) {
    setPhase("customer");
    speak(text, () => setPhase(then));
  }

  function answerCall() {
    setError("");
    const opening = { who: "customer" as const, text: call.opening };
    setTurns([opening]);
    customerSays(call.opening, canSpeak ? "ready" : "typing");
  }

  function startRecording() {
    setError("");
    setLive("");
    stopSpeaking();
    const t = new LiveTranscriber("en-IN", setLive);
    tr.current = t;
    if (!t.start()) {
      setPhase("typing");
      return setError("Your browser can't capture speech here, so please type your answer instead.");
    }
    setPhase("recording");
  }

  async function stopRecording() {
    const t = tr.current;
    if (!t) return;
    tr.current = null;
    const text = (await t.stop()).trim();
    if (t.lastError === "not-allowed" || t.lastError === "service-not-allowed") {
      setPhase("ready");
      return setError("The microphone is blocked. Allow it in your browser's site settings, then press Start speaking again.");
    }
    setLive(text);
    setPhase("review");
  }

  async function sendTurn(text: string, typed: boolean) {
    setPhase("sending");
    setError("");
    const before = turns;
    setTurns([...before, { who: "agent", text, ...(typed ? { typed: true } : {}) }]);
    setLive("");
    setTypedText("");
    const { ok, json } = await post({ action: "turn", call: idx, text, typed });
    if (!ok) {
      setTurns(before);
      if (json.ended) return setPhase("ended");
      setPhase(typed ? "typing" : "ready");
      return setError(json.error || "The line dropped for a moment. Please say that again.");
    }
    setTurns((t) => [...t, { who: "customer", text: json.reply }]);
    customerSays(json.reply, json.ended ? "ended" : typed || !canSpeak ? "typing" : "ready");
  }

  async function hangUp() {
    stopSpeaking();
    setError("");
    const { ok, json } = await post({ action: "end", call: idx });
    if (!ok && !json.ended) return setError(json.error || "Couldn't end the call. Please try again.");
    setPhase("ended");
  }

  function nextCall() {
    setIdx(idx + 1);
    setTurns([]);
    setPhase("brief");
  }

  async function submit() {
    if (sent.current) return;
    sent.current = true;
    stopSpeaking();
    setSubmitting(true);
    setError("");
    const res = await fetch(`/api/assessments/${token}/submit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers: {} }) });
    const json = await res.json().catch(() => ({}));
    setSubmitting(false);
    if (!res.ok) {
      sent.current = false;
      return setError(json.error || "Something went wrong. Please press Submit again.");
    }
    setDone({ result: json.result || null });
  }

  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  if (done) {
    return (
      <div className="card space-y-4">
        <h2 className="font-serif text-2xl font-bold">{done.result ? "Your call test result" : "Thank you, your test is submitted"}</h2>
        {done.result ? <AssessmentResult result={done.result} /> : <p className="text-muted">The employer will review your result and be in touch about next steps.</p>}
        {nextHref && <Link href={nextHref} className="btn-primary">Start the next test</Link>}
        {self && <Link href="/tests" className="btn-ghost">Back to tests</Link>}
      </div>
    );
  }
  if (submitting) return <p className="card text-center text-muted">Scoring your calls… this takes about 20 seconds.</p>;

  if (step === "availability") {
    const choice = (key: "night" | "rotational" | "joining", label: string) => (
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{label}</legend>
        <div className="flex flex-wrap gap-2">
          {SHIFT_OPTIONS[key].map((o) => (
            <button key={o} type="button" onClick={() => setForm({ ...form, [key]: o })} className={`rounded-full border px-3 py-1 text-sm ${form[key] === o ? "border-ink bg-ink text-deep" : "border-line"}`}>{o}</button>
          ))}
        </div>
      </fieldset>
    );
    return (
      <div className="card space-y-5">
        <div>
          <p className="text-xs text-muted">Step 1 of 3</p>
          <h2 className="font-semibold">A few quick questions about the job</h2>
          <p className="text-sm text-muted">{self ? "Practice only: these help you get ready for what recruiters ask." : "These go to the employer with your result."}</p>
        </div>
        {choice("night", "Can you work night shifts?")}
        {choice("rotational", "Are you fine with rotational shifts and week-offs?")}
        {choice("joining", "When can you join?")}
        <div>
          <label className="label" htmlFor="call-loc">Which area and city do you live in?</label>
          <input id="call-loc" className="input" maxLength={80} placeholder="For example, Vashi, Navi Mumbai" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="call-pay">Expected monthly take-home pay (₹, optional)</label>
          <input id="call-pay" className="input" inputMode="numeric" placeholder="For example, 18000" value={form.pay ?? ""} onChange={(e) => setForm({ ...form, pay: e.target.value.replace(/\D/g, "") ? Number(e.target.value.replace(/\D/g, "")) : null })} />
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Languages you can speak at work</legend>
          <div className="flex flex-wrap gap-2">
            {LANGUAGE_OPTIONS.map((l) => {
              const on = form.languages.includes(l);
              return (
                <button key={l} type="button" onClick={() => setForm({ ...form, languages: on ? form.languages.filter((x) => x !== l) : [...form.languages, l] })} className={`rounded-full border px-3 py-1 text-sm ${on ? "border-ink bg-ink text-deep" : "border-line"}`}>{l}</button>
              );
            })}
          </div>
        </fieldset>
        <button className="btn-primary" disabled={saving || !form.night || !form.rotational || !form.joining || form.location.trim().length < 2} onClick={saveAvailability}>{saving ? "Saving…" : "Continue to the calls"}</button>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Step {idx + 2} of 3 · Call {idx + 1} of {calls.length}</span>
        <span className={left < 120 ? "font-semibold text-red-600" : ""}>{clock} left</span>
      </div>

      <div className="rounded-2xl bg-deep p-4 text-sm">
        <p className="font-semibold">{call.company} · {call.kind === "sales" ? "Customer care and sales" : "Customer support"}</p>
        <ul className="mt-2 space-y-1 text-muted">
          {call.brief.map((b) => <li key={b}>• {b}</li>)}
        </ul>
      </div>

      {phase === "brief" ? (
        <div className="space-y-3">
          <p className="text-sm text-muted">Read the brief above. When you&apos;re ready, answer the call. The customer speaks first. Answer out loud as you would on a real call: greet them, listen, help, and close the call politely.</p>
          <button className="btn-primary w-full !py-3" onClick={answerCall}>📞 Answer the call</button>
        </div>
      ) : (
        <>
          <div ref={scroller} className="max-h-80 space-y-2 overflow-y-auto rounded-2xl border border-line p-3">
            {turns.map((t, i) => (
              <div key={i} className={`flex ${t.who === "agent" ? "justify-end" : "justify-start"}`}>
                <p className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${t.who === "agent" ? "bg-brand text-white" : "bg-deep"}`}>
                  <span className="block text-[11px] opacity-70">{t.who === "agent" ? "You" : "Customer"}</span>
                  {t.text || <i>(nothing heard)</i>}
                </p>
              </div>
            ))}
            {phase === "recording" && (
              <div className="flex justify-end"><p className="max-w-[85%] rounded-2xl border border-brand px-3 py-2 text-sm text-muted">{live || "Listening…"}</p></div>
            )}
            {phase === "customer" && <p className="text-xs text-muted">Customer is speaking…</p>}
            {phase === "sending" && <p className="text-xs text-muted">Customer is thinking…</p>}
          </div>

          {phase === "review" && (
            <p className="rounded-xl border border-line p-3 text-sm">{live ? <><span className="text-xs text-muted">We heard: </span>{live}</> : <span className="text-muted">We couldn&apos;t hear anything. Please try again.</span>}</p>
          )}
          {phase === "typing" && (
            <textarea className="input min-h-[5rem]" placeholder="Type what you would say to the customer" maxLength={1200} value={typedText} onChange={(e) => setTypedText(e.target.value)} onPaste={(e) => e.preventDefault()} />
          )}

          <div className="flex flex-wrap gap-3">
            {phase === "ready" && <button className="btn-primary" onClick={startRecording}>● Start speaking</button>}
            {phase === "recording" && <button className="btn-primary" onClick={() => void stopRecording()}>■ Done ({Math.max(0, answerLeft)}s)</button>}
            {phase === "review" && (
              <>
                <button className="btn-ghost" onClick={() => { setLive(""); setPhase("ready"); }}>Say it again</button>
                <button className="btn-primary" disabled={!live} onClick={() => void sendTurn(live, false)}>Send</button>
              </>
            )}
            {phase === "typing" && <button className="btn-primary" disabled={typedText.trim().length < 2} onClick={() => void sendTurn(typedText.trim(), true)}>Send</button>}
            {phase === "customer" && <button className="btn-ghost" onClick={() => { stopSpeaking(); setPhase(canSpeak ? "ready" : "typing"); }}>Skip to my turn</button>}
            {(phase === "ready" || phase === "typing") && turns.some((t) => t.who === "agent") && <button className="btn-ghost" onClick={() => void hangUp()}>End the call</button>}
            {phase === "ready" && canSpeak && <button className="text-xs text-muted underline" onClick={() => setPhase("typing")}>Microphone not working? Type instead</button>}
          </div>

          {phase === "ended" && (
            <div className="space-y-3 rounded-2xl bg-deep p-4 text-sm">
              <p className="font-semibold">Call {idx + 1} has ended.</p>
              {allEnded ? (
                <button className="btn-primary" onClick={() => void submit()}>Submit my calls</button>
              ) : (
                <button className="btn-primary" onClick={nextCall}>Go to call {idx + 2}</button>
              )}
            </div>
          )}
        </>
      )}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
