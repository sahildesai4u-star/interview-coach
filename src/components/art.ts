"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { IdeaId } from "@/lib/types";
import type { Drawing } from "@/rich/ideas";
// The drawings are drawn by code, and that code is most of what such a page needs to run. The server has already drawn everything a visitor first
// sees, so a phone keeps those drawings as they came and fetches drawing code only when something has to move or be drawn anew.
// On the server every drawing is at hand. `typeof window` is settled while building, so none of it ends up in the browser's files.
const server = typeof window === "undefined";

/** A piece of drawing code: there at once on the server, fetched once in a browser. */
export type Lib<T> = { now: () => T | null; get: () => Promise<T> };
const lib = <T>(here: () => T, fetchIt: () => Promise<T>): Lib<T> => {
  let have: T | null = null, coming: Promise<T> | null = null;
  // A phone that loses its connection for a moment may ask again later.
  return { now: () => (server ? (have ??= here()) : have), get: () => (have ? Promise.resolve(have) : (coming ??= fetchIt().then((x) => (have = x)).catch((e) => { coming = null; throw e; }))) };
};
const all = typeof window === "undefined" ? () => (require("@/rich/ideas") as typeof import("@/rich/ideas")).IDEAS : () => null as never;
const idea = (id: IdeaId, fetchIt: () => Promise<Drawing>) => lib<Drawing>(() => all()[id], fetchIt);
export const IDEA: Record<IdeaId, Lib<Drawing>> = {
  kites: idea("kites", () => import("@/rich/idea-kites").then((m) => m.kites)), rep: idea("rep", () => import("@/rich/idea-rep").then((m) => m.rep)), shutter: idea("shutter", () => import("@/rich/idea-shutter").then((m) => m.shutter)),
  house: idea("house", () => import("@/rich/idea-house").then((m) => m.houses)), tree: idea("tree", () => import("@/rich/idea-tree").then((m) => m.trees)), road: idea("road", () => import("@/rich/idea-road").then((m) => m.road)),
  rain: idea("rain", () => import("@/rich/idea-rain").then((m) => m.rain)), hair: idea("hair", () => import("@/rich/idea-hair").then((m) => m.hairs)), hand: idea("hand", () => import("@/rich/idea-hand").then((m) => m.hands)),
  mirror: idea("mirror", () => import("@/rich/idea-mirror").then((m) => m.mirror)), pour: idea("pour", () => import("@/rich/idea-pour").then((m) => m.pour)),
};
/** The rooms of the house, for the question that the rooms answer. */
export const ROOMS = lib(() => (typeof window === "undefined" ? (require("@/rich/idea-house") as typeof import("@/rich/idea-house")) : (null as never)), () => import("@/rich/idea-house"));
export const PLACES = lib(() => (typeof window === "undefined" ? (require("@/rich/places") as typeof import("@/rich/places")) : (null as never)), () => import("@/rich/places"));
export const SPOT_ART = lib(() => (typeof window === "undefined" ? (require("@/rich/spots") as typeof import("@/rich/spots")) : (null as never)), () => import("@/rich/spots"));
export const UNIFORMS = lib(() => (typeof window === "undefined" ? (require("@/rich/uniform") as typeof import("@/rich/uniform")) : (null as never)), () => import("@/rich/uniform"));

/** Once the page has loaded and the phone has a moment. */
export const calm = (run: () => void) => {
  let off = false; const go = () => { if (!off) ("requestIdleCallback" in window ? requestIdleCallback(() => off || run(), { timeout: 2500 }) : setTimeout(() => off || run(), 300)); };
  if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
  return () => { off = true; removeEventListener("load", go); };
};
/** At the first sign that someone uses the page. */
export const touched = (run: () => void) => {
  const on = ["pointerdown", "keydown", "scroll"] as const, stop = () => on.forEach((x) => removeEventListener(x, go)), go = () => { stop(); run(); };
  on.forEach((x) => addEventListener(x, go, { passive: true })); return stop;
};

/** What the server drew, by what it shows, so that the same small piece can be put up again without any code. */
const seen = new Map<string, Element | string>();
const again = (key: string) => { const x = seen.get(key); if (x === undefined || typeof x === "string") return x; const s = x.innerHTML; seen.set(key, s); return s; };
type Html = { __html: string };
const AS_IT_IS: Html = { __html: "" };
/** Markup for one drawing. `key` says everything that it depends on, and `hold` goes on the element it stands in. Say `big` for a scene: it
 *  changes while it moves, so it is never put up again from what stands on the page.
 *  While the code for a new drawing is on its way, the old one stays. */
export function useArt<T>(from: Lib<T>, key: string, draw: (x: T) => string, big = false): { html: Html; hold: (el: Element | null) => void } {
  const kept = useRef<{ key: string; html: Html } | null>(null), [, redo] = useState(0);
  if (kept.current?.key !== key) {
    const have = from.now(); if (kept.current && !server) again(kept.current.key); // read it before it is drawn over
    const old = have || big ? undefined : again(key);
    if (have) kept.current = { key, html: { __html: draw(have) } };
    else if (old !== undefined) kept.current = { key, html: { __html: old } };
    else if (!kept.current) kept.current = { key, html: AS_IT_IS }; // React leaves what the server drew alone
  }
  const ready = kept.current?.key === key;
  useEffect(() => { if (ready) return; let off = false; from.get().then(() => off || redo((n) => n + 1), () => {}); return () => { off = true; }; }, [ready, from, key]);
  const hold = useCallback((el: Element | null) => {
    if (!el || kept.current?.key !== key || kept.current.html !== AS_IT_IS) return;
    if (el.firstChild) { if (!big && !seen.has(key)) seen.set(key, el); }
    else from.get().then(() => { kept.current = null; redo((n) => n + 1); }, () => {}); // it wasn't on the page that the server sent
  }, [key, big, from]);
  return { html: kept.current?.html ?? AS_IT_IS, hold };
}
/** The newest value whose drawings are here. Until they are, the one before it stays, so nothing ever flashes empty. */
export function useDrawn<T>(value: T, ideas: (x: T) => IdeaId[]): T {
  const [shown, show] = useState(value), there = ideas(shown), need = ideas(value).filter((x) => !IDEA[x].now() && !there.includes(x)), want = need.join();
  useEffect(() => { if (shown === value) return; if (!want) return show(value); let off = false; Promise.all(want.split(",").map((x) => IDEA[x as IdeaId].get())).then(() => off || show(value), () => off || show(value)); return () => { off = true; }; }, [value, want, shown]);
  return want ? shown : value;
}
