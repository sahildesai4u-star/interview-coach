import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { CALLERS, gussaBand, type CallerId } from "./shared";
import { heatColor, scribblePath } from "./scribble";
import type { Challenge } from "./token";

// The pictures people share: their score card, and what a chat app shows under a link. Drawn from the short code only.

const INK = "#14213d", PAPER = "#eef1f5", PEN = "#d1352b", GREEN = "#0d7a52", MUTED = "#59647a", LIME = "#e8f55c";
const SEED: Record<CallerId, number> = { verma: 2, sneha: 5, imran: 9 };

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 500 | 800; style: "normal" }[]> | null = null;
function loadFonts() {
  const file = (n: string) => readFile(path.join(process.cwd(), "src/lib/gussa/fonts", n));
  fonts ||= Promise.all([file("AnekLatin-Display.ttf"), file("AnekLatin-Text.ttf"), file("Kalam.woff")]).then(([a, b, c]) => [
    { name: "Anek", data: a, weight: 800 as const, style: "normal" as const },
    { name: "Anek", data: b, weight: 500 as const, style: "normal" as const },
    { name: "Kalam", data: c, weight: 400 as const, style: "normal" as const },
  ]);
  fonts.catch(() => { fonts = null; });
  return fonts;
}

function Temper({ value, seed, w, h, pen }: { value: number; seed: number; w: number; h: number; pen: number }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <path d={scribblePath({ heat: value / 100, seed, w, h, n: 520 })} fill="none" stroke={heatColor(value / 100)} strokeWidth={pen} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
const Logo = ({ size, color = INK }: { size: number; color?: string }) => <div style={{ display: "flex", fontSize: size, fontWeight: 800, letterSpacing: -size * 0.04, color }}>proveo</div>;

/** 1080 by 1350: fits an Instagram post, a story and a WhatsApp chat. */
export async function scoreCard(c: Challenge) {
  const who = CALLERS[c.caller], tone = c.score >= 70 ? GREEN : PEN;
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: PAPER, color: INK, fontFamily: "Anek", fontWeight: 500, padding: "64px 72px 60px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 800, letterSpacing: -1 }}>The Gussa Test</div>
          <Logo size={46} />
        </div>
        <div style={{ display: "flex", position: "relative", marginTop: 40, height: 640, background: "#fff", border: "2px solid #c9d1dd", borderRadius: 10 }}>
          <div style={{ display: "flex", position: "absolute", left: 20, top: 34 }}><Temper value={c.start} seed={SEED[c.caller]} w={400} h={400} pen={6} /></div>
          <div style={{ display: "flex", position: "absolute", left: 430, top: 34 }}><Temper value={c.final} seed={SEED[c.caller]} w={490} h={400} pen={6} /></div>
          <div style={{ display: "flex", position: "absolute", left: 20, top: 424, width: 400, justifyContent: "center", fontSize: 118, fontWeight: 800, color: heatColor(c.start / 100), letterSpacing: -4 }}>{c.start}</div>
          <div style={{ display: "flex", position: "absolute", left: 430, top: 424, width: 490, justifyContent: "center", fontSize: 118, fontWeight: 800, color: heatColor(c.final / 100), letterSpacing: -4 }}>{c.final}</div>
          <div style={{ display: "flex", position: "absolute", left: 0, right: 0, bottom: 26, justifyContent: "center", fontSize: 34, color: MUTED }}>{`${who.name}'s temper, before and after`}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 46, gap: 46 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 250, height: 250, borderRadius: 250, border: `9px solid ${tone}`, background: "#fff", color: tone, transform: "rotate(-6deg)" }}>
            <div style={{ display: "flex", fontSize: 118, fontWeight: 800, lineHeight: 0.95, letterSpacing: -4 }}>{c.score}</div>
            <div style={{ display: "flex", fontSize: 28 }}>out of 100</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontSize: 66, fontWeight: 800, lineHeight: 1, letterSpacing: -2 }}>{gussaBand(c.score)}</div>
            <div style={{ display: "flex", fontFamily: "Kalam", fontSize: 44, color: PEN, marginTop: 20, lineHeight: 1.2 }}>{`can you calm ${c.caller === "sneha" ? "her" : "him"} down better?`}</div>
          </div>
        </div>
        <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", alignItems: "center", fontSize: 38 }}>
          <div style={{ display: "flex" }}>Free, no sign-up</div>
          <div style={{ display: "flex", background: LIME, padding: "12px 26px", fontWeight: 800, fontSize: 42 }}>proveo.in/gussa</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1350, fonts: await loadFonts(), headers: { "Cache-Control": "public, max-age=31536000, immutable" } },
  );
}

/** 1200 by 630: the picture under a shared link. */
export async function linkCard(c: Challenge | null) {
  const who = CALLERS[c?.caller || "verma"];
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: PAPER, color: INK, fontFamily: "Anek", fontWeight: 500, padding: "56px 64px" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 620, justifyContent: "space-between" }}>
          <Logo size={44} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: c ? 92 : 88, fontWeight: 800, lineHeight: 0.98, letterSpacing: -4 }}>{c ? `${c.score} to beat.` : `${who.name} is furious.`}</div>
            <div style={{ display: "flex", fontSize: 40, lineHeight: 1.25, marginTop: 24, color: MUTED, width: 560 }}>{c ? `They took ${who.name} from ${c.start} to ${c.final}. Same angry customer, your turn.` : "Pick up, calm him down, and hear what two interviewers say about you."}</div>
          </div>
          <div style={{ display: "flex" }}><div style={{ display: "flex", background: LIME, padding: "10px 24px", fontSize: 36, fontWeight: 800 }}>Pick up the phone</div></div>
        </div>
        <div style={{ display: "flex", position: "relative", flex: 1, background: "#fff", border: "2px solid #c9d1dd", borderRadius: 10, flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <Temper value={who.start} seed={SEED[who.id]} w={400} h={360} pen={6} />
          <div style={{ display: "flex", fontSize: 54, fontWeight: 800, letterSpacing: -2 }}>{who.name}</div>
          <div style={{ display: "flex", position: "absolute", top: 18, right: 24, fontFamily: "Kalam", fontSize: 32, color: PEN, transform: "rotate(3deg)" }}>{who.waited}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await loadFonts() },
  );
}
