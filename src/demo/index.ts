// @ts-nocheck
// Private preview only: every page runs on made-up data. Nothing here touches the real database.
import { make } from "./engine";
import seed, { IDS } from "./seed";
const db = (globalThis.__demo ||= seed());
const userOf = (as) => { const id = IDS[as]; const p = id && db.profiles.find((x) => x.id === id); return p ? { id, email: p.email, aud: "authenticated", role: "authenticated", app_metadata: { provider: "email" }, user_metadata: { full_name: p.full_name }, created_at: p.created_at, email_confirmed_at: p.created_at } : null; };
export const demoFetch = (as) => { const h = make(db, { service: "service", user: () => userOf(as) }); return (input, init) => h(new Request(typeof input === "string" || input instanceof URL ? String(input) : input.url, { ...init, cache: undefined })); };
export const session = (as) => { const user = userOf(as); return user ? "base64-" + Buffer.from(JSON.stringify({ access_token: "demo", refresh_token: "r", token_type: "bearer", expires_in: 360000, expires_at: Math.floor(Date.now() / 1000) + 360000, user })).toString("base64url") : null; };
