import { NextResponse } from "next/server";
// TEMPORARY: confirms the Anthropic key works (tiny call). Remove after use.
export async function GET(req: Request) {
  if (new URL(req.url).searchParams.get("t") !== "bfb359975c6d74ef271a5f31") return NextResponse.json({ error: "nope" }, { status: 404 });
  const key = (process.env.ANTHROPIC_API_KEY || "").trim();
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: process.env.CLAUDE_FAST_MODEL || "claude-haiku-5-5", max_tokens: 5, messages: [{ role: "user", content: "Say ok" }] }),
  });
  return NextResponse.json({ status: r.status, keyStarts: key.slice(0, 11), keyLength: key.length, keyEnds: key.slice(-4), body: r.ok ? "ok" : (await r.text()).slice(0, 200) });
}
