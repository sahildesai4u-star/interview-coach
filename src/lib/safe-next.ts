/** Only allow redirects to pages on this site: blocks "//evil.com", "/\evil.com", "https://..." and control characters. */
export function safeNext(raw: string | null | undefined, fallback = "/dashboard") {
  const v = (raw || "").trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\") || /[\u0000-\u001f\\]/.test(v)) return fallback;
  return v;
}
