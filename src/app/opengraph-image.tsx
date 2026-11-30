import { ImageResponse } from "next/og";

export const alt = "Proveo — Prove you're ready. Hire with proof.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "linear-gradient(135deg, #f5f6fc 0%, #e9e8ff 55%, #dcd8ff 100%)", color: "#0f1330" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <svg width="88" height="88" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="16" fill="#4f46e5" />
            <path d="M22 50V15h12.5C42.5 15 48 20.2 48 27.3S42.5 39.5 34.5 39.5H22" fill="none" stroke="#fff" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M29.6 27.4l3.4 3.4 6.2-6.8" fill="none" stroke="#34d399" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ fontSize: 60, fontWeight: 800, letterSpacing: -2 }}>Proveo</div>
        </div>
        <div style={{ marginTop: 50, fontSize: 80, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3, display: "flex", flexDirection: "column" }}>
          <span>Prove you&apos;re ready.</span>
          <span style={{ color: "#4f46e5" }}>Hire with proof.</span>
        </div>
        <div style={{ marginTop: 40, fontSize: 30, color: "#566083" }}>AI mock interviews · Spoken English test · Fair candidate screening</div>
      </div>
    ),
    { ...size },
  );
}
