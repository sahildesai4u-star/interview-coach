// @ts-nocheck
// Private preview only: no outside service can be reached from here; AI answers are made up.
export async function register() {
  for (const k of ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "BREVO_API_KEY", "SUPABASE_SERVICE_ROLE_KEY", "TRANSCRIBE_API_KEY", "INBOUND_EMAIL_SECRET", "CRON_SECRET", "RAZORPAY_WEBHOOK_SECRET"]) delete process.env[k];
  process.env.ANTHROPIC_API_KEY = "demo";
  const real = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (input, init) => {
    const url = String(input?.url || input);
    if (url.startsWith("https://api.anthropic.com/")) {
      const body = JSON.parse(init.body); const prompt = body.messages[0].content; const ids = [...prompt.matchAll(/### (\w+)/g)].map((m) => m[1]);
      calls += 1; await new Promise((r) => setTimeout(r, 2500));
      if (calls <= 2) return new Response("{}", { status: 529 }); // the first try fails on purpose, to check the retry screen
      const fill = (s, k = "", i = 0) => { const t = Array.isArray(s.type) ? s.type[0] : s.type; if (s.enum) return s.enum[0]; if (k === "id") return ids[i] || `q${i + 1}`;
        if (t === "object") return Object.fromEntries(Object.entries(s.properties || {}).map(([p, v]) => [p, fill(v, p, i)])); if (t === "array") { const n = /per_question|answers/.test(k) ? ids.length : +(/(?:Exactly|At least) (\d+)/.exec(s.description || "") || [0, 3])[1] || 3; return Array.from({ length: n }, (_, j) => fill(s.items, k, j)); }
        if (t === "number" || t === "integer") return k === "day" ? i + 1 : 66 + ((i * 5) % 20); if (t === "boolean") return false; return "You gave a clear example and named the steps. Finish with what changed."; };
      return Response.json({ content: [{ type: "text", text: JSON.stringify(fill(body.output_config.format.schema)) }], stop_reason: "end_turn" });
    }
    if (/^https?:\/\//.test(url) && !url.includes("vercel")) return new Response("{}", { status: 503 });
    return real(input, init);
  };
}
