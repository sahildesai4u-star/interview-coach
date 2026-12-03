import { ImageResponse } from "next/og";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { englishBand } from "@/lib/assessments/english-content";
import { allow, tooMany } from "@/lib/rate-limit";

// A square image of the signed-in candidate's own score, made to post on WhatsApp, Instagram or LinkedIn.
// Only the owner can make one, and it never shows their name.
const MODE: Record<string, string> = { text: "Chat interview", audio: "Audio interview", video: "Video interview" };

function Ring({ value }: { value: number }) {
  const r = 150, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, value));
  const color = v >= 75 ? "#34d399" : v >= 55 ? "#fbbf24" : "#f87171";
  return (
    <div style={{ display: "flex", position: "relative", width: 380, height: 380, alignItems: "center", justifyContent: "center" }}>
      <svg width="380" height="380" viewBox="0 0 380 380" style={{ position: "absolute", top: 0, left: 0 }}>
        <circle cx="190" cy="190" r={r} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="30" />
        <circle cx="190" cy="190" r={r} fill="none" stroke={color} strokeWidth="30" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} transform="rotate(-90 190 190)" />
      </svg>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ display: "flex", fontSize: 130, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{v}</div>
        <div style={{ display: "flex", fontSize: 28, color: "rgba(255,255,255,0.65)", marginTop: 6 }}>out of 100</div>
      </div>
    </div>
  );
}

function Card({ eyebrow, title, sub, value }: { eyebrow: string; title: string; sub: string; value: number }) {
  return (
    <div style={{ display: "flex", width: "100%", height: "100%", flexDirection: "column", justifyContent: "space-between", padding: 80, color: "#fff", background: "linear-gradient(140deg, #17144a 0%, #2e2a7a 55%, #4338ca 100%)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <svg width="64" height="64" viewBox="0 0 64 64">
          <rect width="64" height="64" rx="16" fill="#0f1330" />
          <circle cx="32" cy="32" r="16" fill="none" stroke="#2a2f5a" strokeWidth="7.5" />
          <circle cx="32" cy="32" r="16" fill="none" stroke="#34d399" strokeWidth="7.5" strokeLinecap="round" strokeDasharray="75 101" transform="rotate(-90 32 32)" />
        </svg>
        <div style={{ display: "flex", fontSize: 46, fontWeight: 800, letterSpacing: -2 }}>proveo</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <Ring value={value} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 700, color: "#34d399", letterSpacing: 3, textTransform: "uppercase" }}>{eyebrow}</div>
          <div style={{ display: "flex", fontSize: 64, fontWeight: 800, lineHeight: 1.05, marginTop: 16 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 30, color: "rgba(255,255,255,0.75)", marginTop: 18 }}>{sub}</div>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30, color: "rgba(255,255,255,0.8)" }}>
        <div>Think you can beat it? Try free</div>
        <div style={{ display: "flex", background: "#fff", color: "#3730a3", borderRadius: 999, padding: "14px 30px", fontWeight: 800 }}>proveo.in</div>
      </div>
    </div>
  );
}

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  const { user } = await getUser();
  if (!user) return new Response("Please sign in.", { status: 401 });
  if (!allow(`card:${user.id}`, 10, 60)) return tooMany();
  const admin = createAdminClient();
  let card: { eyebrow: string; title: string; sub: string; value: number } | null = null;

  if (kind === "interview" && /^[0-9a-f-]{36}$/.test(id)) {
    const { data: iv } = await admin.from("interviews").select("user_id, status, overall_score, target_role, mode").eq("id", id).is("org_id", null).maybeSingle();
    if (iv && iv.user_id === user.id && iv.status === "completed" && iv.overall_score !== null) {
      card = { eyebrow: "My interview score", title: String(iv.target_role || "Mock interview").slice(0, 40), sub: `${MODE[iv.mode] || "AI interview"} · scored by AI`, value: iv.overall_score };
    }
  } else if (kind === "english" && /^[0-9a-f]{64}$/.test(id)) {
    const { data: a } = await admin.from("assessments").select("user_id, status, score, kind").eq("token", id).eq("source", "self").maybeSingle();
    if (a && a.user_id === user.id && a.kind === "english" && a.status === "completed" && a.score !== null) {
      card = { eyebrow: "My spoken English", title: `${englishBand(a.score)} English`, sub: "Read aloud · repeat · speak", value: a.score };
    }
  }
  if (!card) return new Response("Not found.", { status: 404 });

  return new ImageResponse(<Card {...card} />, { width: 1080, height: 1080, headers: { "Cache-Control": "private, no-store" } });
}
