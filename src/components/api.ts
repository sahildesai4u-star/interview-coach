"use client";
/** Sends a change to our own server. Always resolves: on failure `error` holds words for the person. */
export async function send<T = Record<string, unknown>>(url: string, body: unknown): Promise<Partial<T> & { error?: string }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = (await r.json().catch(() => ({}))) as Partial<T> & { error?: string };
    return r.ok ? d : { ...d, error: d.error || "Something went wrong. Please try again." };
  } catch { return { error: "You seem to be offline. Please check your connection and try again." } as Partial<T> & { error?: string }; }
}
