"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { CALL_CLIPS, PANEL_CLIPS, type Span } from "@/lib/gussa/clips";
import { CALLERS, MAX_REPLIES, type CallerId, type Ending, type GussaEvent, type GussaLang, type GussaResult, type Mark, type Panelist, type Seg, type Turn } from "@/lib/gussa/shared";
import type { GussaAudio } from "@/lib/client/gussa-audio";
import { TurnListener, canListen, inAppBrowser } from "@/lib/client/gussa-listen";
import { firstVisit, fireConversion } from "@/lib/analytics";

// Runs one Gussa Test from the first shout to the score. The screens only read this state and call these actions.

export type Stage =
  | "them" // the customer is talking
  | "you" // waiting for the visitor to tap or type
  | "listen" // the microphone is on
  | "type"
  | "wait" // the customer is thinking
  | "over" // the call has just ended
  | "talk" // the two interviewers are talking
  | "sheet" // the marked sheet
  | "care"
  | "stopped"; // can't go on, with a reason

export type Caption = { key: number; who: "them" | Panelist; text: string; seconds: number };
export type Move = { temper: number; by: number; why: string };

export type CallView = {
  stage: Stage;
  temper: number;
  moves: Move[];
  caption: Caption | null;
  said: string;
  /** 0 to 1: how close the silence is to sending what was heard. */
  closing: number;
  mic: "ask" | "on" | "blocked" | "none" | "inapp";
  notice: string;
  turns: Turn[];
  left: number;
  ending: Ending | null;
  marks: Mark[];
  /** Marks the interviewers have reached so far. */
  shown: number[];
  result: GussaResult | null;
  /** The interviewers are done or skipped, but the score hasn't arrived. */
  waitingScore: boolean;
  /** The debrief failed and can be asked for again. */
  retry: boolean;
  began: number;
};

const INTROS: Record<GussaLang, [string, string][]> = {
  hinglish: [["Chalo, darwaza band hai. Toh, kya laga aapko?", "Hmm. Ek minute, main abhi likh hi raha tha."], ["Kya call thi! Mere toh kaan abhi bhi baj rahe hain.", "Haan, customer ne koi kasar nahi chhodi. Rukiye, notes dekhta hoon."]],
  english: [["Okay, the door is shut. So, what did you think?", "Hmm. Give me a second, I was still writing."], ["What a call! My ears are still ringing.", "Yes, that customer did not hold back. Wait, let me look at my notes."]],
};
const HELLO: Record<GussaLang, string> = { hinglish: "Hello? Koi sun raha hai?", english: "Hello? Hello, is anyone there?" };
const FEMALE: Record<CallerId | Panelist, boolean> = { verma: false, sneha: true, imran: false, meera: true, arvind: false };

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const still = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

async function post(body: unknown, signal: AbortSignal) {
  return fetch("/api/gussa", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
}

/** Reads the server's answer one line at a time, while it is still being made. */
async function events(res: Response, on: (e: GussaEvent) => void) {
  const reader = res.body?.getReader();
  if (!reader) throw new Error("no answer");
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    buf += done ? dec.decode() : dec.decode(value, { stream: true });
    let n: number;
    while ((n = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, n).trim();
      buf = buf.slice(n + 1);
      if (line) on(JSON.parse(line) as GussaEvent);
    }
    if (done) return;
  }
}

export function useCall(o: { caller: CallerId; lang: GussaLang; audio: GussaAudio; against?: string; onEmpty: () => void }) {
  const { caller, lang, audio, against } = o;
  const c = CALLERS[caller];
  const file = `${caller}-${lang === "hinglish" ? "hi" : "en"}`;
  const [v, set] = useReducer((s: CallView, p: Partial<CallView> | ((s: CallView) => Partial<CallView>)) => ({ ...s, ...(typeof p === "function" ? p(s) : p) }), {
    stage: "them", temper: c.start, moves: [], caption: null, said: "", closing: 0, mic: "ask", notice: "", turns: [], left: MAX_REPLIES,
    ending: null, marks: [], shown: [], result: null, waitingScore: false, retry: false, began: 0,
  });

  // Things that change faster than the screen, or that old callbacks must see fresh.
  const r = useRef({
    alive: true, token: "", ready: Promise.resolve() as Promise<void>, stage: "them" as Stage, temper: c.start, replies: 0, mic: "ask" as CallView["mic"], ended: null as Ending | null,
    listener: null as TurnListener | null, turn: 0, cut: false, slow: false, asked: false, typed: false, key: 0, skip: false, spoke: 0, stop: new AbortController(), draft: "",
  });
  const s = r.current;
  const go = useCallback((stage: Stage, more: Partial<CallView> = {}) => { s.stage = stage; set({ stage, ...more }); }, [s]);
  const setMic = useCallback((mic: CallView["mic"]) => { s.mic = mic; set({ mic }); }, [s]);

  const heat = useCallback(() => Math.max(0, Math.min(1, (s.temper - 25) / 60)), [s]);

  /** Speaks one line and shows it word by word. Works with recorded, server-made or the device's own voice. */
  const speak = useCallback(async (who: "them" | Panelist, seg: Seg, sound?: { buffer: AudioBuffer; span?: Span } | null) => {
    const seconds = sound ? (sound.span ? sound.span[1] - sound.span[0] : sound.buffer.duration) : Math.min(8, 0.6 + seg.show.length * 0.058);
    set({ caption: { key: ++s.key, who, text: seg.show, seconds } });
    const seat = who === "them" ? "phone" : who;
    if (sound) await audio.play(sound.buffer, seat, { span: sound.span, heat: heat() });
    else await audio.device(seg.say, { female: FEMALE[who === "them" ? caller : who], hindi: lang === "hinglish" }, 1 - heat());
  }, [audio, caller, heat, lang, s]);

  const clip = useCallback(async (name: string, span: Span) => {
    const buffer = await Promise.race([audio.file(`/gussa/${name}.mp3`), wait(2500).then(() => null)]);
    return buffer ? { buffer, span } : null;
  }, [audio]);

  // ---------- the visitor's turn ----------

  const over = useRef<(how: Ending) => void>(() => undefined);
  const send = useRef<(text: string, typed: boolean) => void>(() => undefined);

  const listen = useCallback(() => {
    if (!s.alive) return;
    s.listener?.end();
    audio.session("play-and-record");
    go("listen", { said: "", closing: 0, notice: "" });
    const l = new TurnListener(lang === "hinglish" ? "hi-IN" : "en-IN", {
      words: (said, closing) => { s.spoke = performance.now(); if (s.mic !== "on") setMic("on"); set({ said, closing }); },
      finished: (text) => { if (text) send.current(text, false); else go("you"); },
      quiet: (sec) => {
        if (sec < 9) return;
        l.end();
        if (s.asked) { go("you", { notice: "Tap Speak when you're ready." }); return; }
        // He is on a phone line with nobody talking. He says what anyone would.
        s.asked = true; s.slow = true;
        void (async () => {
          go("them");
          audio.session("playback");
          await speak("them", { say: HELLO[lang], show: HELLO[lang] }, await clip(file, CALL_CLIPS[file].hello));
          if (s.alive && s.stage === "them") listen();
        })();
      },
      trouble: (t) => {
        audio.session("playback");
        if (t === "blocked") { setMic("blocked"); go("type", { notice: "The microphone is blocked for this site. You can type, or allow it in your browser's site settings and tap Speak." }); }
        else if (t === "broken") { setMic("none"); go("type", { notice: "This browser can't turn speech into words. Type your side of the call." }); }
        else go("you", { notice: "Tap Speak and start talking." });
      },
    });
    s.listener = l;
    l.start();
  }, [audio, clip, file, go, lang, s, setMic, speak]);

  const yourTurn = useCallback(() => {
    s.cut = false; s.slow = false; s.asked = false;
    if (s.typed) go("type", { said: "", closing: 0 });
    else if (s.mic === "on") listen();
    else go(s.mic === "ask" ? "you" : "type", { said: "", closing: 0 });
  }, [go, listen, s]);

  // ---------- his reply ----------

  send.current = (raw, typed) => {
    const text = raw.replace(/\s+/g, " ").trim();
    if (!text || !s.alive) return;
    s.listener?.end();
    audio.session("playback");
    const turn = ++s.turn, before = s.temper, { cut, slow } = s;
    s.cut = false;
    s.slow = false;
    s.replies += 1;
    s.typed = typed; // someone who typed goes on typing until they press Speak
    const mine: Turn = { who: "you", text, temper: before, ...(typed ? { typed: true as const } : {}) };
    set((x) => ({ turns: [...x.turns, mine], said: text, closing: 0, notice: "" }));
    go("wait");

    const queue: { seg: Seg; audio?: string; rate?: number }[] = [];
    let streamOver = false, failed = "", expired = false, wake = () => undefined as void;
    let started = false;
    const poke = () => { const w = wake; wake = () => undefined; w(); };

    s.ready = s.ready.then(async () => {
      try {
        const res = await post({ a: "turn", token: s.token, text, typed, cut, slow }, s.stop.signal);
        if (!res.ok) { expired = res.status === 410; failed = ((await res.json().catch(() => ({}))) as { error?: string }).error || "The line dropped. Say that again."; return; }
        await events(res, (e) => {
          if (e.k === "mood") {
            s.temper = e.temper;
            set((x) => ({ temper: e.temper, moves: [...x.moves, { temper: e.temper, by: e.temper - before, why: e.why }] }));
          } else if (e.k === "seg") { queue.push(e); poke(); }
          else if (e.k === "end") {
            s.token = e.token; s.ended = e.ended;
            set((x) => ({ left: e.left, ...(e.heard ? { turns: x.turns.map((t) => (t === mine ? { ...t, text: e.heard! } : t)) } : {}) }));
          } else if (e.k === "error") failed = e.message;
        });
      } catch { failed = "The internet dropped for a second. Say that again."; }
      finally { streamOver = true; poke(); }
    });

    void (async () => {
      // A breath or a "hmm" while the answer is on its way, so the line never feels dead.
      void wait(420).then(async () => {
        const thinks = CALL_CLIPS[file].think;
        if (!s.alive || started || streamOver || turn !== s.turn || queue.length) return;
        const hum = await clip(file, thinks[(s.replies + thinks.length - 1) % thinks.length]);
        if (hum && !started && s.stage === "wait" && turn === s.turn) void audio.play(hum.buffer, "phone", { span: hum.span, heat: heat() });
      });
      for (;;) {
        if (!queue.length) {
          if (streamOver) break;
          await new Promise<void>((res) => { wake = res; });
          continue;
        }
        if (!s.alive || turn !== s.turn || s.cut) break;
        const e = queue.shift()!;
        if (!started) { started = true; go("them"); }
        const buffer = e.audio ? audio.decode(e.audio, e.rate || 16000) : null;
        set((x) => {
          const last = x.turns.at(-1);
          return { turns: last?.who === "them" ? [...x.turns.slice(0, -1), { ...last, text: `${last.text} ${e.seg.show}` }] : [...x.turns, { who: "them", text: e.seg.show, temper: s.temper }] };
        });
        await speak("them", e.seg, buffer ? { buffer } : null);
        if (s.alive && turn === s.turn && !s.cut) await wait(110);
      }
      await s.ready;
      if (!s.alive || turn !== s.turn) return;
      if (failed) {
        if (expired) { go("stopped", { notice: failed }); return; }
        s.replies -= 1;
        s.draft = text;
        set((x) => ({ turns: x.turns.slice(0, x.turns.lastIndexOf(mine)) }));
        go(typed || s.mic !== "on" ? "type" : "you", { notice: failed, said: "" });
        return;
      }
      if (s.ended) { over.current(s.ended); return; }
      if (!s.cut) yourTurn();
    })();
  };

  // ---------- after the call ----------

  const debrief = useCallback(async () => {
    const intro = Math.random() < 0.5 ? 0 : 1, panel = `panel-${lang === "hinglish" ? "hi" : "en"}`;
    const lines: { who: Panelist; mark: number; seg: Seg; audio?: string; rate?: number }[] = [];
    let done = false, failed = false, result: GussaResult | null = null, wake = () => undefined as void;
    const poke = () => { const w = wake; wake = () => undefined; w(); };
    set({ retry: false, waitingScore: false });
    s.skip = false;

    const stream = s.ready.then(async () => {
      try {
        const res = await post({ a: "finish", token: s.token }, s.stop.signal);
        if (!res.ok) throw new Error("finish");
        await events(res, (e) => {
          if (e.k === "marks") set({ marks: e.marks, turns: e.turns });
          else if (e.k === "talk") { lines.push({ ...e.line, audio: e.audio, rate: e.rate }); poke(); }
          else if (e.k === "result") { result = e.result; set({ result: e.result }); }
          else if (e.k === "error") failed = true;
        });
        if (!result) failed = true;
      } catch { failed = true; }
      finally { done = true; poke(); }
    });

    await wait(still() ? 500 : 2100); // the call screen shrinks to the light in the door
    if (!s.alive) return;
    go("talk", { caption: null });
    audio.lean(0.12, 0.05);
    await wait(500);
    for (let i = 0; i < 2 && s.alive && !s.skip; i++) {
      audio.lean(0.3 + i * 0.25, 1.6);
      const say = INTROS[lang][intro][i];
      await speak(i ? "arvind" : "meera", { say, show: say }, await clip(panel, PANEL_CLIPS[panel].intro[intro][i]));
      await wait(200);
    }
    audio.lean(0.95, 2);
    while (s.alive && !s.skip) {
      if (!lines.length) { if (done) break; await new Promise<void>((res) => { wake = res; }); continue; }
      const l = lines.shift()!;
      if (l.mark >= 0) set((x) => ({ shown: x.shown.includes(l.mark) ? x.shown : [...x.shown, l.mark] }));
      const buffer = l.audio ? audio.decode(l.audio, l.rate || 24000) : null;
      await speak(l.who, l.seg, buffer ? { buffer } : null);
      await wait(lines.length ? 140 : 320);
    }
    if (!s.alive) return;
    if (!done) set({ waitingScore: true, caption: null });
    await stream;
    if (!s.alive) return;
    if (failed || !result) { set({ retry: true, waitingScore: false, caption: null }); return; }
    set((x) => ({ shown: x.marks.map((_, i) => i), caption: null, waitingScore: false }));
    go("sheet");
    fireConversion("try_scored", { label: "gussa test" });
  }, [audio, clip, go, lang, s, speak]);

  over.current = (how) => {
    s.listener?.end();
    s.turn += 1; // anything still arriving belongs to a call that is over
    audio.session("playback");
    audio.line(false);
    if (how === "care") { audio.stop(); go("care", { ending: how }); return; }
    audio.blip("end");
    go("over", { ending: how, caption: null, notice: "" });
    void debrief();
  };

  // ---------- start and end ----------

  useEffect(() => {
    // React runs effects twice while developing, so the first pass must be able to start again.
    s.alive = true;
    s.stop = new AbortController();
    if (!canListen()) setMic(inAppBrowser() ? "inapp" : "none");
    set({ began: Date.now() });
    const clips = CALL_CLIPS[file].opening, run = ++s.turn;
    let blocked = false;
    s.ready = (async () => {
      const ask = async () => post({ a: "start", caller, lang, against, first: firstVisit() }, s.stop.signal);
      const res = await ask().catch(async () => { await wait(1200); return ask(); });
      const j = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!res.ok || !j.token) throw new Error(j.error || "The call couldn't connect. Check your internet and pick up again.");
      s.token = j.token;
    })();
    s.ready.catch((e: Error) => {
      if (!s.alive || e.name === "AbortError") return;
      blocked = true;
      audio.stop(); audio.line(false); s.listener?.end();
      go("stopped", { notice: /fetch|network/i.test(e.message) ? "The call couldn't connect. Check your internet and pick up again." : e.message });
    });
    void (async () => {
      await wait(still() ? 100 : 650);
      if (!s.alive || run !== s.turn) return;
      audio.line(true);
      const lines = c.opening[lang];
      set({ turns: [{ who: "them", text: lines.join(" "), temper: c.start }] });
      for (let i = 0; i < lines.length; i++) {
        const sound = await clip(file, clips[i]);
        if (!s.alive || blocked || run !== s.turn || s.cut) return;
        await speak("them", { say: lines[i], show: lines[i] }, sound);
        await wait(90);
      }
      if (s.alive && !blocked && run === s.turn && !s.cut) yourTurn();
    })();
    const hide = () => { if (document.hidden && s.stage === "listen") { s.listener?.end(); audio.session("playback"); go("you", { notice: "Tap Speak to carry on." }); } };
    document.addEventListener("visibilitychange", hide);
    return () => {
      s.alive = false;
      s.stop.abort();
      s.listener?.end();
      audio.stop();
      document.removeEventListener("visibilitychange", hide);
    };
    // One call per mount: a new call is a new component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const interrupt = useCallback((next: () => void) => {
    if (s.stage === "them" && s.turn) { s.cut = true; audio.stop(); }
    // His last words may still be arriving: whatever is said now waits for them.
    void s.ready.then(() => { if (s.ended && s.alive && s.stage !== "over" && s.stage !== "talk") over.current(s.ended); }).catch(() => undefined);
    next();
  }, [audio, s]);

  return {
    v,
    speakUp: useCallback(() => { audio.unlock(); interrupt(listen); }, [audio, interrupt, listen]),
    sendNow: useCallback(() => s.listener?.finish(), [s]),
    typeInstead: useCallback(() => { const heard = s.listener?.text() || ""; s.listener?.end(); audio.session("playback"); if (heard) s.draft = heard; interrupt(() => go("type", { notice: "" })); }, [audio, go, interrupt, s]),
    draft: useCallback(() => { const d = s.draft; s.draft = ""; return d; }, [s]),
    sendTyped: useCallback((t: string) => send.current(t, true), []),
    hangUp: useCallback(() => { if (s.replies < 1) { o.onEmpty(); return; } audio.stop(); over.current("you"); }, [audio, o, s]),
    skip: useCallback(() => { s.skip = true; audio.stop(); }, [audio, s]),
    again: useCallback(() => { void debrief(); }, [debrief]),
    audioLevel: useCallback(() => audio.level(), [audio]),
    /** How loudly the visitor's words are arriving, for the ring around the microphone. */
    pulse: useCallback(() => Math.max(0, 1 - (performance.now() - s.spoke) / 420), [s]),
  };
}
export type Call = ReturnType<typeof useCall>;
