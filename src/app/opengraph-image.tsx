import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Proveo: prove you're ready, hire with proof.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The picture shown when a Proveo link is shared: the same paper, ink, highlighter and handwriting as the site. Made once, at build time.
export default async function Image() {
  const hand = await readFile(join(process.cwd(), "node_modules/@fontsource/kalam/files/kalam-latin-400-normal.woff"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "70px 76px", background: "#eef1f5", color: "#14213d" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 700 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <svg width="68" height="68" viewBox="0 0 64 64">
              <rect width="64" height="64" rx="16" fill="#0f1330" />
              <circle cx="32" cy="32" r="16" fill="none" stroke="#2a2f5a" strokeWidth="7.5" />
              <circle cx="32" cy="32" r="16" fill="none" stroke="#34d399" strokeWidth="7.5" strokeLinecap="round" strokeDasharray="75 101" transform="rotate(-90 32 32)" />
            </svg>
            <div style={{ fontSize: 50, fontWeight: 800, letterSpacing: -2 }}>proveo</div>
          </div>
          <div style={{ marginTop: 46, fontSize: 84, fontWeight: 800, lineHeight: 1.08, letterSpacing: -4, display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
            <span>Prove you&apos;re ready.</span>
            <span style={{ background: "#e8f55c", padding: "0 14px", marginLeft: -14 }}>Hire with proof.</span>
          </div>
          <div style={{ marginTop: 40, fontSize: 29, color: "#59647a" }}>AI mock interviews, spoken English test, fair hiring</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 268, height: 268, borderRadius: 999, border: "10px solid #0d7a52", background: "#fff", color: "#0d7a52", transform: "rotate(-6deg)" }}>
            <div style={{ fontSize: 128, fontWeight: 800, lineHeight: 1, letterSpacing: -5 }}>74</div>
            <div style={{ fontSize: 28, fontWeight: 700 }}>out of 100</div>
          </div>
          <div style={{ fontFamily: "Kalam", fontSize: 38, marginTop: 34, color: "#14213d", transform: "rotate(-3deg)" }}>every answer, marked up</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Kalam", data: hand, weight: 400, style: "normal" }] },
  );
}
