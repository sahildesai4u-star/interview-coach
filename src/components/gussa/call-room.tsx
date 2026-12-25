"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CALLERS, type CallerId, type GussaLang } from "@/lib/gussa/shared";
import type { GussaAudio } from "@/lib/client/gussa-audio";
import { useCall } from "./use-call";
import CallView from "./call-view";
import DoorView from "./door-view";
import SheetView from "./sheet-view";
import type { Rival } from "./ring";

type Props = {
  caller: CallerId;
  lang: GussaLang;
  rival?: Rival;
  audio: GussaAudio;
  /** Where the ringing card sits, so the call can grow out of it. */
  from: DOMRect | null;
  onClose: () => void;
  onAgain: (caller: CallerId, lang: GussaLang) => void;
};

/** The whole Gussa Test after picking up: one full screen that goes from the call, to the door, to the marked sheet. */
export default function CallRoom({ caller, lang, rival, audio, from, onClose, onAgain }: Props) {
  const box = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);
  const [open, setOpen] = useState(false);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    audio.close();
    // Give the page back the history entry we took, so Back keeps working as people expect.
    if (window.history.state?.gussa) window.history.back();
    onClose();
  }, [audio, onClose]);

  const call = useCall({ caller, lang, audio, against: rival?.code, onEmpty: close });
  const { stage } = call.v;

  useLayoutEffect(() => {
    const d = box.current!;
    if (!d.open) d.showModal();
    const root = document.documentElement, was = root.style.overflow;
    root.style.overflow = "hidden";
    if (from) {
      const w = window.innerWidth, h = window.innerHeight;
      d.style.setProperty("--from", `inset(${Math.max(0, from.top)}px ${Math.max(0, w - from.right)}px ${Math.max(0, h - from.bottom)}px ${Math.max(0, from.left)}px round 14px)`);
    }
    const id = requestAnimationFrame(() => setOpen(true));
    return () => { cancelAnimationFrame(id); root.style.overflow = was; };
  }, [from]);

  // When the keyboard comes up, the room shrinks to what is left, so the text box is never behind it.
  useEffect(() => {
    const vv = window.visualViewport, d = box.current;
    if (!vv || !d) return;
    const fit = () => {
      const up = window.innerHeight - vv.height > 120 && vv.scale < 1.05;
      d.style.height = up ? `${Math.round(vv.height)}px` : "";
      d.style.top = up ? `${Math.round(vv.offsetTop)}px` : "";
    };
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => { vv.removeEventListener("resize", fit); vv.removeEventListener("scroll", fit); };
  }, []);

  // The phone's Back button should leave the call, not the site.
  useEffect(() => {
    if (!window.history.state?.gussa) window.history.pushState({ ...window.history.state, gussa: true }, "");
    const back = () => { if (closing.current) return; closing.current = true; audio.close(); onClose(); };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [audio, onClose]);

  // Once the light has filled the screen there is no need to keep drawing the room behind it.
  const [lit, setLit] = useState(false);
  useEffect(() => {
    if (stage !== "sheet") return;
    const t = setTimeout(() => setLit(true), 1300);
    return () => clearTimeout(t);
  }, [stage]);

  const c = CALLERS[caller];
  const dark = stage === "over" || stage === "talk";

  return (
    <dialog
      ref={box}
      className={`gussa-room ${open ? "is-open" : ""}`}
      data-stage={stage}
      aria-label={`Practice call with ${c.name}`}
      onCancel={(e) => { e.preventDefault(); if (stage === "sheet" || stage === "stopped" || stage === "care" || !call.v.turns.some((t) => t.who === "you")) close(); else if (!dark) call.hangUp(); }}
    >
      {(dark || (stage === "sheet" && !lit)) && <DoorView call={call} onClose={close} />}
      {stage !== "sheet" && stage !== "talk" && <CallView call={call} caller={caller} lang={lang} audio={audio} rival={rival} onClose={close} />}
      {stage === "sheet" && call.v.result && <SheetView view={call.v} result={call.v.result} caller={caller} lang={lang} rival={rival} audio={audio} onClose={close} onAgain={onAgain} />}
    </dialog>
  );
}
