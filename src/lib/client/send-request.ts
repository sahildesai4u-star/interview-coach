/**
 * fetch for buttons and forms. When no reply comes back at all (connection dropped), it answers like a normal error
 * reply, so the page shows a message and the button works again instead of staying busy.
 */
export async function sendRequest(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    return new Response(JSON.stringify({ error: "We couldn't reach the site. Check your connection and try again." }), { status: 503, headers: { "Content-Type": "application/json" } });
  }
}
