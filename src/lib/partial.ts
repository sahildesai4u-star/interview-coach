/** Reads as much as it can of a JSON answer that is still being written, so the page can fill in while the AI works. */
export function partial(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{");
  if (start < 0) return null;
  const s = text.slice(start), stack: string[] = [];
  let str = false, esc = false, safe = 0, safeStack: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (str) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') str = false; continue; }
    if (ch === '"') str = true;
    else if (ch === "{" || ch === "[") stack.push(ch === "{" ? "}" : "]");
    else if (ch === "}" || ch === "]") { stack.pop(); safe = i + 1; safeStack = [...stack]; }
    else if (ch === ",") { safe = i; safeStack = [...stack]; }
  }
  if (!safe) return null;
  try { return JSON.parse(s.slice(0, safe) + safeStack.reverse().join("")) as Record<string, unknown>; } catch { return null; }
}
