import { ImageResponse } from "next/og";

export const alt = "Proveo — Prove you're ready. Hire with proof.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#141210", color: "#f5efe8" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 84, height: 84, borderRadius: 20, background: "#c6613f", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 56, fontWeight: 800, color: "#fff" }}>P</div>
          <div style={{ fontSize: 56, fontWeight: 700 }}>Proveo</div>
        </div>
        <div style={{ marginTop: 48, fontSize: 76, fontWeight: 700, lineHeight: 1.08, display: "flex", flexDirection: "column" }}>
          <span>Prove you&apos;re ready.</span>
          <span style={{ color: "#e8805c" }}>Hire with proof.</span>
        </div>
        <div style={{ marginTop: 40, fontSize: 30, color: "#b9afa3" }}>AI mock interviews · Spoken English test · Fair candidate screening</div>
      </div>
    ),
    { ...size },
  );
}
