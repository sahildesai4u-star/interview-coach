// Runs before each build on Netlify. A release costs credits and a stopped build doesn't, so a key that the AI turns away is found here first.
// Counting words is free and uses nothing of the daily limit. The key itself is never printed.
const key = (process.env.CLINICS_ANTHROPIC_KEY || "").trim();
if (process.env.NETLIFY !== "true") process.exit(0);
await google();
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

// Google sign-in: Google is asked with a made-up code. "invalid_grant" means it knows both values and only the code is wrong; "invalid_client" means a value is wrong.
// Neither value is ever printed.
async function google() {
  const id = (process.env.GOOGLE_CLIENT_ID || "").trim(), secret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
  if (!id && !secret) return console.log("Google sign-in: not set up, so no button.");
  if (!id || !secret) { console.log(`Google sign-in: ${id ? "GOOGLE_CLIENT_SECRET" : "GOOGLE_CLIENT_ID"} is missing.`); process.exit(1); }
  try {
    const r = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", signal: AbortSignal.timeout(15_000), headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code: "release-check", client_id: id, client_secret: secret, redirect_uri: "https://proveo.in/api/google/back" }),
    });
    const said = String((await r.json().catch(() => ({})))?.error || "").replace(/[^a-z_]/g, "").slice(0, 40);
    console.log(said === "invalid_grant" ? "Google sign-in: both values accepted." : `Google sign-in: Google answered ${r.status} ${said}.`);
    if (["invalid_client", "unauthorized_client"].includes(said)) process.exit(1);
  } catch (e) { console.log(`Google sign-in: no answer (${e.name}), so not checked.`); }
}
