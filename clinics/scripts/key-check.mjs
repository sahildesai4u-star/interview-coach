// Runs before each build on Netlify. A release costs credits and a stopped build doesn't, so a key that the AI turns away is found here first.
// Counting words is free and uses nothing of the daily limit. The key itself is never printed.
const key = (process.env.CLINICS_ANTHROPIC_KEY || "").trim();
if (process.env.NETLIFY !== "true") process.exit(0);
if (!key) { console.log("AI key: not visible while building, so not checked."); process.exit(0); }
try {
  const r = await fetch("https://api.anthropic.com/v1/messages/count_tokens", {
    method: "POST", signal: AbortSignal.timeout(15_000),
    headers: { "content-type": "application/json", "anthropic-version": "2023-06-01", "x-api-key": key },
    body: JSON.stringify({ model: (process.env.CLAUDE_MODEL || "claude-sonnet-5-5").trim(), messages: [{ role: "user", content: "Namaste" }] }),
  });
  if (r.ok) console.log("AI key: accepted.");
  else {
    const said = String((await r.json().catch(() => ({})))?.error?.message || "").replaceAll(key, "[key]").slice(0, 160);
    console.log(`AI key: turned away (${r.status}). ${said}`);
    if ([400, 401, 403].includes(r.status)) process.exit(1);
  }
} catch (e) { console.log(`AI key: no answer (${e.name}), so not checked.`); }
