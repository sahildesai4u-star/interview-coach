import "server-only";

/* Server-side speech-to-text fallback. OFF unless TRANSCRIBE_API_KEY is set.
   Speaks the OpenAI-compatible /audio/transcriptions API, so OpenAI, Groq and similar providers all work.
   When it is on, a candidate's answer audio is sent to that provider ONLY if the browser's live captions failed
   for that answer, and it is never stored by us. The privacy, about and invite pages switch their wording
   automatically with this flag. */

export function serverTranscribeEnabled() {
  return Boolean((process.env.TRANSCRIBE_API_KEY || "").trim());
}

export const TRANSCRIBE_MAX_BYTES = 4_000_000; // stays under the serverless request limit
export const TRANSCRIBE_MAX_PER_INTERVIEW = 15; // 6 questions, with room for retakes

export async function transcribeAudio(file: Blob, filename: string): Promise<string> {
  const key = (process.env.TRANSCRIBE_API_KEY || "").trim();
  if (!key) throw new Error("not_configured");
  const base = (process.env.TRANSCRIBE_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = process.env.TRANSCRIBE_MODEL || "whisper-1";

  const fd = new FormData();
  fd.append("file", file, filename);
  fd.append("model", model);
  fd.append("language", "en");
  fd.append("response_format", "json");
  fd.append("temperature", "0");

  const res = await fetch(`${base}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: fd,
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`transcribe_${res.status}`);
  const data = (await res.json()) as { text?: string };
  return String(data.text || "").trim();
}
