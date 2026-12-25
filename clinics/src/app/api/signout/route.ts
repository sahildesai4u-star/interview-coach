import { json, oops, sameOrigin, signOut } from "@/lib/session";
export async function POST(req: Request) { if (!sameOrigin(req)) return oops("Please reload the page.", 403); await signOut(); return json({ ok: true }); }
