"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AudioAnalyzer } from "@/lib/client/audio-analyzer";
import { LiveTranscriber, speak, speechSupported, stopSpeaking } from "@/lib/client/speech";
import { VideoAnalyzer, loadVisionModels } from "@/lib/client/video-analyzer";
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
}: {
  interviewId: string;
  role: string;
  mode: "audio" | "video";
  language: string;
  questions: Q[];
  answeredIds: string[];
  /** Employer-invited interview: no re-dos, no coaching prompts, result goes to the employer. */
  sponsored?: { orgName: string; doneUrl: string } | null;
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

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioA = useRef<AudioAnalyzer | null>(null);
  const videoA = useRef<VideoAnalyzer | null>(null);
  const trans = useRef<LiveTranscriber | null>(null);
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
        .catch(() => setError("Couldn't load the camera analysis. Check your internet and refresh."));
    }
    return () => {
      stopSpeaking();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (timer.current) clearInterval(timer.current);
    };
  }, [video]);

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
    } catch {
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
    speak(questions[i].question, () => setPhase((p) => (p === "asking" ? "ready" : p)));
  }

  async function startAnswer() {
    if (!streamRef.current) return;
    stopSpeaking();
    setTranscript("");
    setSeconds(0);
    setPhase("recording");
    audioA.current = new AudioAnalyzer();
    await audioA.current.start(streamRef.current);
    if (video && videoRef.current) {
      videoA.current = new VideoAnalyzer(videoRef.current);
      videoA.current.start().catch(() => {});
    }
    trans.current = new LiveTranscriber("en-IN", setTranscript);
    if (!trans.current.start()) setCanTranscribe(false);
    const started = Date.now();
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      setSeconds(s);
      setLevel(audioA.current?.level || 0);
      if (videoA.current) setLive({ ...videoA.current.live });
      if (s >= MAX_ANSWER_SECONDS) stopAnswer();
    }, 250);
  }

  function stopAnswer() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    const text = trans.current?.stop() || "";
    setTranscript(text);
    const m = { ...(audioA.current?.stop(text) || {}), ...(videoA.current?.stop() || {}) };
    metricsRef.current = m;
    audioA.current = null;
    videoA.current = null;
    setPhase("review");
  }

  async function submitAnswer() {
    const text = (canTranscribe ? transcript : typed).trim();
    if (!text) {
      setError(canTranscribe ? "We didn't catch any speech. Tap Re-record and speak clearly." : "Please type what you said.");
      return;
    }
    setError("");
    const res = await fetch(`/api/interview/${interviewId}/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: q.id,
        text,
        seconds: metricsRef.current.duration_s,
        metrics: sponsored ? undefined : metricsRef.current,
        tabSwitches: sponsored ? tabSwitches.current : undefined,
      }),
    });
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error || "Couldn't save your answer.");
      return;
    }
    if (isLast) {
      setPhase("finishing");
      streamRef.current?.getTracks().forEach((t) => t.stop());
      const f = await fetch(`/api/interview/${interviewId}/finish`, { method: "POST" });
      if (!f.ok) {
        setError((await f.json().catch(() => ({}))).error || "Couldn't finish. Please try again.");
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
        <h2 className="text-lg font-semibold">{sponsored ? "Submitting your interview…" : "Scoring your interview…"}</h2>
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
            <h2 className="text-lg font-semibold">Before you start</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
              <li>Find a quiet place{video ? " with light on your face" : ""}.</li>
              <li>The interviewer reads each question aloud — turn your volume up.</li>
              <li>Tap <b>Start answering</b>, speak naturally, then tap <b>Done</b>. Up to 3 minutes per answer.</li>
              {video && <li>Keep your phone at eye level, about an arm's length away, with your shoulders in view.</li>}
              {sponsored ? (
                <>
                  <li>Once you save an answer you can&apos;t change it, just like a real interview.</li>
                  <li>Only your words are sent to {sponsored.orgName}. {video ? "Your video and voice stay" : "Your voice stays"} on this device.</li>
                </>
              ) : (
                <li>{video ? "Your video and voice are" : "Your voice is"} analysed on this device — only your words and scores are saved.</li>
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
            <p className="text-xs font-semibold uppercase tracking-wide text-brand">{q.type.replace("_", " ")}</p>
            <h2 className="text-lg font-semibold leading-snug">{q.question}</h2>

            {(phase === "asking" || phase === "ready") && (
              <div className="flex flex-wrap gap-3">
                <button className="btn-primary" onClick={startAnswer}>🎙 Start answering</button>
                <button className="btn-ghost" onClick={() => ask(index)}>🔊 Repeat question</button>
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
                {canTranscribe ? (
                  <div>
                    <p className="text-xs font-semibold uppercase text-muted">What we heard</p>
                    <p className="mt-1 rounded-xl bg-paper p-3 text-sm">{transcript || "(nothing — try again)"}</p>
                  </div>
                ) : (
                  <div>
                    <label className="label">Type what you said</label>
                    <textarea className="input min-h-32" value={typed} onChange={(e) => setTyped(e.target.value)} />
                  </div>
                )}
                <div className="flex flex-wrap justify-between gap-3">
                  {(!sponsored || !(canTranscribe ? transcript : typed).trim()) && (
                    <button className="btn-ghost" onClick={() => ask(index)}>↺ {sponsored ? "Try again" : "Re-record"}</button>
                  )}
                  <button className="btn-primary" onClick={submitAnswer}>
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
