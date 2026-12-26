import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { PRACTICE, PRACTICE_USER } from "./flag";
import { seed, type Db, type Row } from "./seed";

// A stand-in for the database, for the practice copy only. The admin talks to it through the ordinary Supabase client,
// so every page and button runs the same code as on the live site. It understands the small part of the database's
// web language that this app uses, and refuses anything else out loud instead of guessing.

type Saved = { at: number; tables: Db };
const BIG = ["page_views", "guest_tries", "ai_usage", "email_log"]; // made again from the same recipe unless something was written to them
const FILE = path.join(os.tmpdir(), "proveo-practice.json");
const KEY = "practice/interviews-v2.json";
const BLOB = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

async function pull(): Promise<Saved | null> {
  try {
    if (!BLOB()) return JSON.parse(await fs.readFile(FILE, "utf8")) as Saved;
    const { get } = await import("@vercel/blob");
    const r = await get(KEY, { access: "private", useCache: false });
    return r && r.statusCode === 200 ? ((await new Response(r.stream).json()) as Saved) : null;
  } catch {
    return null;
  }
}
async function push(s: Saved) {
  const body = JSON.stringify(s);
  if (!BLOB()) return fs.writeFile(FILE, body);
  const { put } = await import("@vercel/blob");
  await put(KEY, body, { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 60 });
}

type Box = { at: number; db: Db; touched: Set<string> };
const mem = globalThis as unknown as { __practice?: { box: Promise<Box> | null; till: number; queue: Promise<unknown> } };
const state = (mem.__practice ??= { box: null, till: 0, queue: Promise.resolve() });

async function open(): Promise<Box> {
  const saved = await pull();
  // A week-old practice copy starts again, so that its dates stay close to today.
  const fresh = !saved || Date.now() - saved.at > 7 * 86400_000;
  const at = fresh ? Date.now() : saved.at;
  const db = seed(at);
  const touched = new Set<string>();
  if (!fresh) for (const [t, rows] of Object.entries(saved.tables)) { db[t] = rows; touched.add(t); }
  return { at, db, touched };
}
function load(): Promise<Box> {
  if (!state.box || Date.now() > state.till) {
    state.till = Date.now() + (BLOB() ? 1500 : 300);
    state.box = open();
  }
  return state.box;
}
function write<T>(tables: string[], f: (db: Db) => T): Promise<T> {
  const run = state.queue.then(async () => {
    const box = await open();
    const out = f(box.db);
    for (const t of tables) box.touched.add(t);
    await push({ at: box.at, tables: Object.fromEntries([...box.touched].map((t) => [t, box.db[t]])) });
    state.box = Promise.resolve(box);
    state.till = Date.now() + (BLOB() ? 1500 : 300);
    return out;
  });
  state.queue = run.catch(() => null);
  return run;
}
/** Puts the made-up people back as they were at the start. */
export async function resetPractice() {
  if (!PRACTICE) throw new Error("Practice copies only");
  await state.queue;
  await push({ at: Date.now(), tables: {} });
  state.box = null;
}

// ---------- reading a request ----------

const cmp = (a: unknown, b: string): number => {
  if (typeof a === "number") return a - Number(b);
  if (typeof a === "string" && /^\d{4}-\d\d-\d\dT/.test(a)) return Date.parse(a) - Date.parse(b);
  return String(a) < b ? -1 : String(a) > b ? 1 : 0;
};
const unquote = (s: string) => (s.startsWith('"') && s.endsWith('"') ? s.slice(1, -1).replace(/\\(.)/g, "$1") : s);
function split(s: string): string[] {
  const out: string[] = [];
  let depth = 0, q = false, cur = "";
  for (const ch of s) {
    if (ch === '"') q = !q;
    if (!q && ch === "(") depth++;
    if (!q && ch === ")") depth--;
    if (ch === "," && !depth && !q) { out.push(cur); cur = ""; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}
const like = (v: unknown, pat: string, ci: boolean) => {
  if (v === null || v === undefined) return false;
  const re = new RegExp(`^${pat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/[%*]/g, ".*").replace(/_/g, ".")}$`, ci ? "is" : "s");
  return re.test(String(v));
};
function test(row: Row, col: string, expr: string): boolean {
  if (expr.startsWith("not.")) return !test(row, col, expr.slice(4));
  const i = expr.indexOf("."), op = expr.slice(0, i), raw = expr.slice(i + 1), [top, deep] = col.split("->>"), v = (deep ? (row[top] as Row | null)?.[deep] : row[col]) ?? null;
  switch (op) {
    case "eq": return v !== null && String(v) === unquote(raw);
    case "neq": return v !== null && String(v) !== unquote(raw);
    case "gt": return v !== null && cmp(v, raw) > 0;
    case "gte": return v !== null && cmp(v, raw) >= 0;
    case "lt": return v !== null && cmp(v, raw) < 0;
    case "lte": return v !== null && cmp(v, raw) <= 0;
    case "like": return like(v, unquote(raw), false);
    case "ilike": return like(v, unquote(raw), true);
    case "is": return raw === "null" ? v === null : raw === "true" ? v === true : v === false;
    case "in": return v !== null && split(raw.slice(1, -1)).map(unquote).includes(String(v));
    case "cs": return Array.isArray(v) && split(raw.slice(1, -1)).map(unquote).every((x) => (v as unknown[]).map(String).includes(x));
    default: throw new Error(`Practice database: "${op}" is not known`);
  }
}
const SKIP = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);
function match(row: Row, q: URLSearchParams): boolean {
  for (const [k, v] of q) {
    if (SKIP.has(k)) continue;
    if (k === "or") {
      if (!split(v.slice(1, -1)).some((p) => { const i = p.indexOf("."); return test(row, p.slice(0, i), p.slice(i + 1)); })) return false;
    } else if (!test(row, k, v)) return false;
  }
  return true;
}
// Which column leads to which table, for the few places that read a row together with the one it belongs to.
const LINK: Record<string, string> = { org_roles: "org_role_id", organizations: "org_id", profiles: "user_id" };
function pick(db: Db, row: Row, select: string): Row {
  const parts = split(select.replace(/\s/g, ""));
  if (parts.length === 1 && parts[0] === "*") return row;
  const out: Row = {};
  for (const p of parts) {
    const m = /^(\w+)\((.*)\)$/.exec(p);
    if (m) { const hit = (db[m[1]] || []).find((r) => r.id === row[LINK[m[1]]]); out[m[1]] = hit ? pick(db, hit, m[2]) : null; }
    else if (p === "*") Object.assign(out, row);
    else out[p] = row[p] ?? null;
  }
  return out;
}
const DEFAULTS: Record<string, () => Row> = {
  support_tickets: () => ({ status: "open", unread_by_user: false, unread_by_admin: true, source: "web", email_token: randomUUID().replace(/-/g, "") }),
  ticket_messages: () => ({ is_admin: false, source: "web" }),
  organizations: () => ({ used_interviews: 0, used_screens: 0, used_tests: 0, included_tests: 0, autopay: false, payment_status: "none", overage_due_inr: 0, overage_billed_inr: 0, billing_cycle: "monthly", self_serve: false, period_start: new Date().toISOString() }),
  app_errors: () => ({ status: "open", count: 1 }),
};
const KEYS: Record<string, string> = { app_settings: "key", org_billing_admin: "org_id", admin_state: "user_id" };

// The few steps that live inside the real database.
const RPC: Record<string, (db: Db, a: Record<string, never>) => unknown> = {
  add_credits: (db, a) => { const p = db.profiles.find((x) => x.id === a.p_user); if (p) p[`credits_${a.p_mode}`] = Number(p[`credits_${a.p_mode}`] || 0) + Number(a.p_n); return null; },
  add_pass: (db, a) => { const p = db.profiles.find((x) => x.id === a.p_user); if (p) Object.assign(p, { pass_until: new Date(Date.now() + Number(a.p_days) * 86400_000).toISOString(), pass_reports: Number(p.pass_reports || 0) + Number(a.p_reports) }); return null; },
  add_cv_credit: (db, a) => { const p = db.profiles.find((x) => x.id === a.p_user); if (p) p.cv_credits = Number(p.cv_credits || 0) + Number(a.p_n); return null; },
  add_english_credit: (db, a) => { const p = db.profiles.find((x) => x.id === a.p_user); if (p) p.english_credits = Number(p.english_credits || 0) + Number(a.p_n); return null; },
  add_ats_credit: (db, a) => { const p = db.profiles.find((x) => x.id === a.p_user); if (p) p.ats_credits = Number(p.ats_credits || 0) + Number(a.p_n); return null; },
  use_credit: () => false,
  tidy_admin_records: () => null,
  note_error: (db, a) => {
    const rows = db.app_errors, now = new Date().toISOString(), had = rows.find((x) => x.key === a.p_key);
    if (had) Object.assign(had, { count: Number(had.count) + 1, last_at: now, detail: a.p_detail, status: "open" });
    else rows.unshift({ id: randomUUID(), key: a.p_key, side: a.p_side, title: a.p_title, detail: a.p_detail, count: 1, status: "open", first_at: now, last_at: now, fixed_at: null, fixed_by: null });
    return null;
  },
};

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => new Response(body === null ? "null" : JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

async function rest(req: Request, url: URL): Promise<Response> {
  const name = url.pathname.replace(/^\/rest\/v1\//, ""), q = url.searchParams, prefer = req.headers.get("prefer") || "";
  if (name.startsWith("rpc/")) {
    const fn = RPC[name.slice(4)];
    if (!fn) return json({ message: `Practice database: ${name} is not known` }, 404);
    const args = (await req.json().catch(() => ({}))) as Record<string, never>;
    return json(await write(["profiles", "app_errors"], (db) => fn(db, args)));
  }
  const one = (req.headers.get("accept") || "").includes("pgrst.object");
  const shape = (db: Db, rows: Row[], total: number, status: number) => {
    const select = q.get("select") || "*", out = rows.map((r) => pick(db, r, select)), range = { "content-range": `${out.length ? `0-${out.length - 1}` : "*"}/${/count=/.test(prefer) ? total : "*"}` };
    if (req.method === "HEAD") return new Response(null, { status: 200, headers: range });
    if (!one) return json(out, status, range);
    return out.length === 1 ? json(out[0], status, range) : json({ code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `The result contains ${out.length} rows`, hint: null }, 406);
  };
  if (req.method === "GET" || req.method === "HEAD") {
    const { db } = await load(), table = db[name];
    if (!table) return json({ code: "42P01", message: `relation "public.${name}" does not exist` }, 404);
    const rows = table.filter((r) => match(r, q));
    const order = (q.get("order") || "").split(",").filter(Boolean).map((o) => { const [c, d] = o.split("."); return { c, d: d === "desc" ? -1 : 1 }; });
    if (order.length) rows.sort((a, b) => { for (const { c, d } of order) { const x = a[c] ?? null, y = b[c] ?? null; if (x === y) continue; if (x === null) return d === 1 ? 1 : -1; if (y === null) return d === 1 ? -1 : 1; const n = cmp(x, String(y)); if (n) return n * d; } return 0; });
    const from = Number(q.get("offset") || 0), cut = rows.slice(from, from + Math.min(1000, Number(q.get("limit") || 1000)));
    return shape(db, cut, rows.length, 200);
  }
  const back = prefer.includes("return=representation");
  const body = req.method === "DELETE" ? null : ((await req.json().catch(() => null)) as Row | Row[] | null);
  const { db, rows } = await write([name], (d) => {
    d[name] ??= [];
    if (req.method === "POST") {
      const key = q.get("on_conflict") || KEYS[name] || "id", merge = prefer.includes("merge-duplicates");
      const made = (Array.isArray(body) ? body : [body || {}]).map((b) => {
        const had = merge ? d[name].find((r) => b[key] !== undefined && r[key] === b[key]) : undefined;
        if (had) return Object.assign(had, b);
        const row: Row = { ...(KEYS[name] ? {} : { id: randomUUID() }), created_at: new Date().toISOString(), ...(DEFAULTS[name]?.() || {}), ...b };
        d[name].unshift(row);
        return row;
      });
      return { db: d, rows: made };
    }
    const hit = d[name].filter((r) => match(r, q));
    if (req.method === "PATCH") for (const r of hit) Object.assign(r, body);
    else if (req.method === "DELETE") d[name] = d[name].filter((r) => !hit.includes(r));
    return { db: d, rows: hit };
  });
  return back ? shape(db, rows, rows.length, req.method === "POST" ? 201 : 200) : new Response(null, { status: req.method === "POST" ? 201 : 204 });
}

async function answer(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const req = new Request(input, init), url = new URL(req.url);
  if (url.pathname.startsWith("/rest/v1/")) {
    try { return await rest(req, url); } catch (e) { console.error("Practice database", (e as Error).message, url.pathname + url.search); return json({ message: (e as Error).message }, 500); }
  }
  // Files and accounts: an empty cupboard, and a deleted account takes its rows with it.
  const gone = /^\/auth\/v1\/admin\/users\/([\w-]+)$/.exec(url.pathname);
  if (gone && req.method === "DELETE") {
    await write(["profiles", "interviews", "payments", "support_tickets", "interview_feedback"], (d) => { d.profiles = d.profiles.filter((p) => p.id !== gone[1]); for (const t of ["interviews", "payments", "support_tickets", "interview_feedback"]) d[t] = (d[t] || []).filter((r) => r.user_id !== gone[1]); });
    return json({});
  }
  if (gone) return json({ id: gone[1], aud: "authenticated", app_metadata: {}, user_metadata: {}, created_at: "" });
  if (url.pathname.startsWith("/storage/v1/")) return json([]);
  return json({ message: "Not part of the practice copy" }, 404);
}

export function practiceClient() {
  if (!PRACTICE) throw new Error("Practice copies only");
  return createClient("http://practice.invalid", "practice", { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: answer } });
}

/** The signed-in side of the practice copy: always the same made-up owner. */
export function practiceSession() {
  const db = practiceClient(), user = { ...PRACTICE_USER, app_metadata: { provider: "google", providers: ["google"] }, user_metadata: {}, aud: "authenticated", created_at: "2026-11-24T05:00:00Z" };
  return Object.assign(Object.create(db) as typeof db, {
    from: db.from.bind(db), rpc: db.rpc.bind(db),
    auth: { getUser: async () => ({ data: { user }, error: null }), getSession: async () => ({ data: { session: { user, access_token: "practice" } }, error: null }), signOut: async () => ({ error: null }), exchangeCodeForSession: async () => ({ data: { user: null }, error: new Error("Practice copy") }) },
  }) as unknown as typeof db;
}
export { BIG };
