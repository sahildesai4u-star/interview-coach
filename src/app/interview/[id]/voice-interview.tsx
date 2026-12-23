"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui";
import { useRouter } from "next/navigation";
import { AudioAnalyzer } from "@/lib/client/audio-analyzer";
import { LiveTranscriber, speak, speechSupported, stopSpeaking } from "@/lib/client/speech";
import { AnswerRecorder } from "@/lib/client/recorder";
import { VideoAnalyzer, loadVisionModels } from "@/lib/client/video-analyzer";
import { reportProblem } from "@/lib/client/report-problem";
import { MAX_ANSWER_SECONDS } from "@/lib/config";

type Q = { id: string; type: string; question: string };
type Phase = "setup" | "asking" | "ready" | "recording" | "review" | "finishing";

export default function VoiceInterview({
  interviewId,
  role,
  mode,
  language,
  questions,
  answeredIds,
  sponsored = null,
  serverTranscribe = false,
}: {
  interviewId: string;
  role: string;
  mode: "audio" | "video";
  language: string;
  questions: Q[];
  answeredIds: string[];
  /** Employer-invited interview: no re-dos, no coaching prompts, result goes to the employer. */
  sponsored?: { orgName: string; doneUrl: string } | null;
  /** Server can transcribe a recording when the browser's live captions fail (off unless a provider key is set). */
  serverTranscribe?: boolean;
}) {
  const router = useRouter();
  const video = mode === "video";
  const startIndex = Math.max(0, questions.findIndex((q) => !answeredIds.includes(q.id)));
  const [index, setIndex] = useState(startIndex === -1 ? 0 : startIndex);
  const [phase, setPhase] = useState<Phase>("setup");
  const [error, setError] = useState("");
  const [transcript, setTranscript] = useState("");
  const [typed, setTyped] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [level, setLevel] = useState(0);
  const [live, setLive] = useState({ eyeContact: true, upright: true, face: true });
  const [modelsReady, setModelsReady] = useState(!video);
  const [canTranscribe, setCanTranscribe] = useState(true);
  const [transcribing, setTranscribing] = useState(false);
  const [micHint, setMicHint] = useState("");

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioA = useRef<AudioAnalyzer | null>(null);
  const videoA = useRef<VideoAnalyzer | null>(null);
  const trans = useRef<LiveTranscriber | null>(null);
  const recorder = useRef<AnswerRecorder | null>(null);
  const stopping = useRef(false);
  const metricsRef = useRef<Record<string, number>>({});
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const tabSwitches = useRef(0);

  const q = questions[index];
  const isLast = index === questions.length - 1;

  // Sponsored interviews: count how often the candidate leaves the tab (shown to the employer as information only).
  useEffect(() => {
    if (!sponsored) return;
    const onVis = () => {
      if (document.visibilityState === "hidden") tabSwitches.current += 1;
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [sponsored]);

  useEffect(() => {
    setCanTranscribe(speechSupported());
    if (video) {
      loadVisionModels()
        .then(() => setModelsReady(true))
        .catch(() => {
          setError("Couldn't load the camera analysis. Check your internet and refresh.");
          reportProblem(interviewId, "camera_analysis");
        });
    }
    return () => {
      stopSpeaking();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (timer.current) clearInterval(timer.current);
    };
  }, [video, interviewId]);

  async function begin() {
    setError("");
    // iPhone Safari only allows speech output that starts during a tap — unlock it now.
    if ("speechSynthesis" in window) window.speechSynthesis.speak(new SpeechSynthesisUtterance(" "));
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: video ? { width: 640, height: 480, facingMode: "user" } : false,
      });
      streamRef.current = stream;
      if (video && videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      ask(index);
    } catch (e) {
      reportProblem(interviewId, (e as DOMException)?.name === "NotAllowedError" ? "camera_blocked" : "camera_missing");
      setError(
        video
          ? "Please allow camera and microphone access (tap the lock icon in the address bar), then try again."
          : "Please allow microphone access (tap the lock icon in the address bar), then try again.",
      );
    }
  }

  // Video element is rendered from the start for video mode; attach stream when it mounts.
  useEffect(() => {
    if (video && videoRef.current && streamRef.current && !videoRef.current.srcObject) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  });

  function ask(i: number) {
    setPhase("asking");
    setTranscript("");
    setTyped("");
    setError("");
    setMicHint("");
    setTranscribing(false);
    speak(questions[i].question, () => setPhase((p) => (p === "asking" ? "ready" : p)));
  }

  async function startAnswer() {
    if (!streamRef.current) return;
    stopSpeaking();
    stopping.current = false;
    setTranscript("");
    setError("");
    setMicHint("");
    setSeconds(0);
    setPhase("recording");
    // Start the browser's speech recogniser first, right after the tap: it is the most easily starved of the
    // microphone once the level meter and recorder are also listening (a cause of "didn't catch any speech" on Android).
    trans.current = new LiveTranscriber("en-IN", setTranscript);
    if (!trans.current.start()) setCanTranscribe(false);
    recorder.current = serverTranscribe ? new AnswerRecorder() : null;
    recorder.current?.start(streamRef.current);
    audioA.current = new AudioAnalyzer();
    await audioA.current.start(streamRef.current);
    if (video && videoRef.current) {
      videoA.current = new VideoAnalyzer(videoRef.current);
      videoA.current.start().catch(() => {});
    }
    const started = Date.now();
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      setSeconds(s);
      setLevel(audioA.current?.level || 0);
      if (videoA.current) setLive({ ...videoA.current.live });
      if (s >= MAX_ANSWER_SECONDS) stopAnswer();
    }, 250);
  }

  async function stopAnswer() {
    if (stopping.current) return;
    stopping.current = true;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    // Wait for the browser to deliver the last words before reading the transcript.
    const t = trans.current;
    const text = (await t?.stop()) || "";
    setTranscript(text);
    const m = { ...(audioA.current?.stop(text) || {}), ...(videoA.current?.stop() || {}) };
    metricsRef.current = m;
    audioA.current = null;
    videoA.current = null;
    const clip = await (recorder.current?.stop() ?? Promise.resolve(null));
    recorder.current = null;
    setPhase("review");

    const words = text.split(/\s+/).filter(Boolean).length;
    const spoke = (m.duration_s || 0) >= 3;
    if (words >= 3 || !spoke) {
      if (!words) setMicHint(hintFor(t?.lastError));
      return;
    }
    // Live captions caught (almost) nothing although the candidate spoke: try the server fallback, if it is switched on.
    if (serverTranscribe && clip) {
      setTranscribing(true);
      try {
        const fd = new FormData();
        fd.append("audio", clip, "answer.webm");
        const res = await fetch(`/api/interview/${interviewId}/transcribe`, { method: "POST", body: fd });
        const data = (await res.json().catch(() => ({}))) as { text?: string };
        if (res.ok && data.text && data.text.split(/\s+/).filter(Boolean).length > words) {
          setTranscript(data.text);
          setTranscribing(false);
          return;
        }
      } catch {
        /* fall through to the typing option */
      }
      setTranscribing(false);
    }
    if (!words) {
      setMicHint(hintFor(t?.lastError));
      if (speechSupported()) reportProblem(interviewId, "speech");
    }
  }

  function hintFor(err?: string) {
    if (err === "not-allowed" || err === "service-not-allowed") return "Speech recognition is blocked in this browser. Check the microphone permission for this site, or type your answer below.";
    if (err === "network") return "Speech recognition needs a steady internet connection. Check your connection, record again, or type your answer below.";
    if (err === "audio-capture") return "Another app may be using the microphone. Close it, record again, or type your answer below.";
    return "We couldn't pick up your voice that time. Record again, or type your answer below.";
  }

  async function submitAnswer() {
    const spokenText = canTranscribe ? transcript.trim() : "";
    const useTyped = !spokenText;
    const text = useTyped ? typed.trim() : spokenText;
    if (!text) {
      setError(canTranscribe ? "We didn't catch any speech. Record again, or type your answer in the box." : "Please type what you said.");
      return;
    }
    setError("");
    // No reply at all (connection dropped or the site timed out): say so instead of leaving the button looking dead.
    const noReply = () => {
      reportProblem(interviewId, "no_response");
      return null;
    };
    const res = await fetch(`/api/interview/${interviewId}/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: q.id,
        text,
        typed: useTyped || undefined,
        seconds: metricsRef.current.duration_s,
        metrics: sponsored ? undefined : metricsRef.current,
        tabSwitches: sponsored ? tabSwitches.current : undefined,
      }),
    }).catch(noReply);
    if (!res) {
      setError("We couldn't reach the site. Check your connection and try again.");
      return;
    }
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error || "Couldn't save your answer.");
      return;
    }
    if (isLast) {
      setPhase("finishing");
      streamRef.current?.getTracks().forEach((t) => t.stop());
      const f = await fetch(`/api/interview/${interviewId}/finish`, { method: "POST" }).catch(noReply);
      if (!f?.ok) {
        if (f?.status === 504) noReply();
        setError((await f?.json().catch(() => ({})))?.error || "Couldn't finish. Please try again.");
        setPhase("review");
        return;
      }
      router.push(sponsored ? sponsored.doneUrl : `/results/${interviewId}`);
      return;
    }
    const next = index + 1;
    setIndex(next);
    ask(next);
  }

  const mm = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  if (phase === "finishing") {
    return (
      <div className="card mx-auto max-w-xl text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-brand/20 border-t-brand" />
        <h2 className="font-serif text-xl font-bold">{sponsored ? "Submitting your interview…" : "Scoring your interview…"}</h2>
        <p className="mt-1 text-sm text-muted">
          {sponsored ? `Sending your answers to ${sponsored.orgName}. Please keep this page open, about 30–60 seconds.` : `Reviewing your answers${video ? ", voice and body language" : " and voice"}. About 30–60 seconds.`}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>{video ? "Video" : "Audio"} interview · {role}{sponsored ? ` · ${sponsored.orgName}` : ""}</span>
        <span>Question {index + 1} of {questions.length}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full bg-brand transition-all" style={{ width: `${((index + (phase === "review" ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>

      {video && (
        <div className="relative overflow-hidden rounded-2xl bg-black">
          <video ref={videoRef} muted playsInline className="aspect-[4/3] w-full -scale-x-100 object-cover" />
          {phase === "recording" && (
            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 text-xs font-semibold">
              <span className="rounded-full bg-red-600 px-2 py-0.5 text-white">● REC {mm}</span>
              {!live.face && <span className="rounded-full bg-amber-500 px-2 py-0.5 text-white">Move into frame</span>}
              {!sponsored && live.face && !live.eyeContact && <span className="rounded-full bg-amber-500 px-2 py-0.5 text-white">Look at the camera</span>}
              {!sponsored && !live.upright && <span className="rounded-full bg-amber-500 px-2 py-0.5 text-white">Sit up straight</span>}
            </div>
          )}
          {phase === "setup" && (
            <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/80">
              {sponsored ? "Your camera preview will appear here. Video stays on your device and is never uploaded." : "Your camera preview will appear here. Video is analysed on your phone and never uploaded."}
            </div>
          )}
        </div>
      )}

      <div className="card space-y-4">
        {phase === "setup" ? (
          <>
            <h2 className="font-serif text-xl font-bold">Before you start</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
              <li>Find a quiet place{video ? " with light on your face" : ""}.</li>
              <li>The interviewer reads each question aloud — turn your volume up.</li>
              <li>Tap <b>Start answering</b>, speak naturally, then tap <b>Done</b>. Up to 3 minutes per answer.</li>
              {video && <li>Keep your phone at eye level, about an arm's length away, with your shoulders in view.</li>}
              {sponsored ? (
                <>
                  <li>Once you save an answer you can&apos;t change it, just like a real interview.</li>
                  <li>Only your words are sent to {sponsored.orgName}. {video ? "Your video and voice stay" : "Your voice stays"} on this device{serverTranscribe ? ", unless live captions fail for an answer: then that one answer's audio is sent securely to be turned into text and is not kept" : ""}.</li>
                </>
              ) : (
                <li>{video ? "Your video and voice are" : "Your voice is"} analysed on this device — only your words and scores are saved{serverTranscribe ? ". If live captions fail for an answer, that one answer's audio is sent securely to be turned into text and is not kept" : ""}.</li>
              )}
            </ul>
            {!canTranscribe && (
              <p className="rounded-xl bg-accent/10 p-3 text-sm">
                This browser can't turn speech into text. For the best result use <b>Chrome</b> (Android/computer) or <b>Safari</b> (iPhone). You can still continue and type what you said after each answer.
              </p>
            )}
            <button className="btn-primary w-full" onClick={begin} disabled={!modelsReady}>
              {modelsReady ? `Allow ${video ? "camera & mic" : "microphone"} and start` : "Loading camera analysis…"}
            </button>
          </>
        ) : (
          <>
            <p className="text-xs font-semibold text-brand">{q.type.replace("_", " ")}</p>
            <h2 className="text-lg font-semibold leading-snug">{q.question}</h2>

            {(phase === "asking" || phase === "ready") && (
              <div className="flex flex-wrap gap-3">
                <button className="btn-primary" onClick={startAnswer}><Icon name="mic" className="mr-2 h-4 w-4" />Start answering</button>
                <button className="btn-ghost" onClick={() => ask(index)}><Icon name="speaker" className="mr-2 h-4 w-4" />Repeat question</button>
              </div>
            )}

            {phase === "recording" && (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="h-3 w-3 animate-pulse rounded-full bg-red-600" />
                  <span className="text-sm font-semibold">Recording · {mm} / 3:00</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                    <div className="h-full bg-emerald-500 transition-all" style={{ width: `${Math.round(level * 100)}%` }} />
                  </div>
                </div>
                {canTranscribe && (
                  <p className="min-h-16 rounded-xl bg-paper p-3 text-sm text-muted">{transcript || "Listening…"}</p>
                )}
                <button className="btn-primary w-full" onClick={stopAnswer}>Done</button>
              </div>
            )}

            {phase === "review" && (
              <div className="space-y-3">
                {transcribing ? (
                  <div className="flex items-center gap-3 rounded-xl bg-paper p-3 text-sm text-muted">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand/20 border-t-brand" />
                    Checking your recording…
                  </div>
                ) : canTranscribe && transcript.trim() ? (
                  <div>
                    <p className="text-xs font-semibold uppercase text-muted">What we heard</p>
                    <p className="mt-1 rounded-xl bg-paper p-3 text-sm">{transcript}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {canTranscribe && <p className="rounded-xl bg-accent/10 p-3 text-sm">{micHint || hintFor()}</p>}
                    <label className="label">Type your answer</label>
                    <textarea className="input min-h-32" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type what you would have said" />
                  </div>
                )}
                <div className="flex flex-wrap justify-between gap-3">
                  {(!sponsored || !(canTranscribe && transcript.trim() ? transcript : typed).trim()) && (
                    <button className="btn-ghost" onClick={() => ask(index)} disabled={transcribing}>↺ {sponsored ? "Try again" : "Re-record"}</button>
                  )}
                  <button className="btn-primary" onClick={submitAnswer} disabled={transcribing}>
                    {isLast ? (sponsored ? "Finish & submit" : "Finish & get my score") : "Save & next question"}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}
