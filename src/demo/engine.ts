// @ts-nocheck
// Small in-memory stand-in for Supabase, test data only.
import { randomUUID, randomBytes } from "node:crypto";
const REL = { org_roles: { organizations: ["org_id", "id"] }, candidate_invites: { org_roles: ["org_role_id", "id"] }, org_members: { organizations: ["org_id", "id"] } };
const DEFAULTS = { profiles:{credits_audio:0,credits_video:0,ats_credits:0,english_credits:0,cv_credits:0,pass_reports:0,is_admin:false,blocked:false,onboarded:false,email_optout:false,cv_uploads_30d:0},
 interviews:{status:"in_progress",questions:[],answers:{},paid:false,price_inr:0,integrity:{}}, payments:{status:"created",purpose:"unlock"}, org_payments:{status:"created",gst_inr:0}, support_tickets:{status:"open",unread_by_user:false,unread_by_admin:true,category:"other",source:"web"}, ticket_messages:{is_admin:false,source:"web"},
 candidate_invites:{email_status:"pending",direct:false}, assessments:{status:"invited",items:[],via_credit:false}, ats_checks:{via_credit:false,source:"check"}, cv_builds:{status:"ready",paid:false}, cv_screens:{status:"screened",missing_must_haves:[]}, organizations:{} };
const TOKENS = { support_tickets:"email_token", candidate_invites:"token", assessments:"token", certificates:"token", org_share_links:"token" };
const UNIQUE = { org_payments:["provider_order_id"], profiles:["id"], interview_feedback:["interview_id"], app_settings:["key"], org_interview_reports:["interview_id"], cv_build_results:["build_id"] };
export function make(db, ctl = {}) {
  const T = (t) => (db[t] ||= []);
  const num = (v) => (v === null || v === undefined ? v : typeof v === "number" ? v : isNaN(Date.parse(v)) || !/^\d{4}-/.test(v) ? (isNaN(+v) || v === "" ? v : +v) : Date.parse(v));
  const cmp = (row, col, op, val) => {
    const m = col.split("->>"); const x = m.length > 1 ? row[m[0]]?.[m[1]] ?? null : row[col] ?? null;
    switch (op) {
      case "eq": return String(x) === val && x !== null; case "neq": return x !== null && String(x) !== val;
      case "is": return val === "null" ? x === null : String(x) === val;
      case "gt": return x !== null && num(x) > num(val); case "gte": return x !== null && num(x) >= num(val);
      case "lt": return x !== null && num(x) < num(val); case "lte": return x !== null && num(x) <= num(val);
      case "ilike": case "like": return x !== null && new RegExp("^" + val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\*|%/g, ".*") + "$", "i").test(String(x));
      case "in": return x !== null && val.slice(1, -1).split(",").map((s) => s.replace(/^"|"$/g, "")).includes(String(x));
      case "cs": try { const want = JSON.parse(val); return Array.isArray(want) ? want.every((w) => (x||[]).includes(w)) : Object.entries(want).every(([k, v]) => x?.[k] === v); } catch { return false; }
      default: throw new Error("op " + op);
    }
  };
  const test = (row, col, expr) => { let neg = false; if (expr.startsWith("not.")) { neg = true; expr = expr.slice(4); } const i = expr.indexOf("."); const r = cmp(row, col, expr.slice(0, i), expr.slice(i + 1)); return neg ? !r : r; };
  const split = (s) => { const out = []; let d = 0, c = ""; for (const ch of s) { if (ch === "(") d++; if (ch === ")") d--; if (ch === "," && !d) { out.push(c); c = ""; } else c += ch; } if (c) out.push(c); return out; };
  const project = (t, row, sel) => {
    if (!sel || sel === "*") return { ...row };
    const o = {};
    for (const raw of split(sel)) { const p = raw.trim(); const m = p.match(/^(\w+)(?:!\w+)?\((.*)\)$/s);
      if (m) { const [fk, pk] = REL[t][m[1]]; const r = T(m[1]).find((x) => x[pk] === row[fk]); o[m[1]] = r ? project(m[1], r, m[2]) : null; }
      else if (p === "*") Object.assign(o, row); else o[p] = row[p] ?? null; }
    return o;
  };
  const J = (b, s = 200, h = {}) => new Response(b === null ? null : JSON.stringify(b), { status: s, headers: { "content-type": "application/json", ...h } });
  const RPC = {
    add_credits: (a) => { const p = T("profiles").find((x) => x.id === a.p_user); p[`credits_${a.p_mode}`] += a.p_n; },
    use_credit: (a) => { const p = T("profiles").find((x) => x.id === a.p_user); const k = `credits_${a.p_mode}`; if (p[k] > 0) { p[k]--; return true; } return false; },
    add_org_tests: (a) => { const o = T("organizations").find((x) => x.id === a.p_org); o.included_tests = (o.included_tests || 0) + (a.p_n || 0); },
    add_ats_credit: (a) => { T("profiles").find((x) => x.id === a.p_user).ats_credits += a.p_n || 1; },
    consume_ats_credit: (a) => { const p = T("profiles").find((x) => x.id === a.p_user); if (p.ats_credits > 0) { p.ats_credits--; return true; } return false; },
    save_interview_answer: (a) => { const r = T("interviews").find((x) => x.id === a.p_id); if (!r || r.scoring_at || (a.p_once && r.answers?.[a.p_qid]?.text)) return false; r.answers = { ...r.answers, [a.p_qid]: a.p_answer }; return true; },
    consume_org_quota: () => true, refund_org_quota: () => null, refund_credit: () => null, count_transcription: () => 1,
  };
  return async function handle(req) {
    const u = new URL(req.url); const path = u.pathname; const me = ctl.user?.(req) ?? null;
    if (path === "/__ctl") { const b = await req.json(); Object.assign(ctl, b); return J({ ok: 1 }); }
    if (path === "/__db") return J(db);
    if (path.startsWith("/auth/v1/user")) return me ? J(me) : J({ code: 401, error_code: "bad_jwt", msg: "no" }, 401);
    if (path.startsWith("/auth/v1/")) return J({ msg: "not in the demo" }, 400);
    if (path.startsWith("/storage/")) return J({ Key: "x", signedURL: "/x" });
    if (path.startsWith("/rest/v1/rpc/")) { const f = path.split("/").pop(); const a = await req.json().catch(() => ({})); (ctl.rpcs ||= []).push([f, a]); if (ctl.fail === f) return J({ message: "test failure", code: "XX000" }, 500); return J(RPC[f] ? RPC[f](a) ?? null : null); }
    if (!path.startsWith("/rest/v1/")) return J({}, 404);
    const t = path.split("/").pop(); const q = u.searchParams; const meth = req.method;
    if (ctl.fail === `${meth}:${t}`) return J({ message: "test failure", code: "XX000" }, 500);
    const isUser = req.headers.get("authorization") !== `Bearer ${ctl.service || "service"}`;
    const pref = req.headers.get("prefer") || ""; const accept = req.headers.get("accept") || "";
    const reserved = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);
    const match = (row) => { for (const [k, v] of q) { if (reserved.has(k)) continue; if (k === "or") { if (!split(v.slice(1, -1)).some((e) => { const i = e.indexOf("."); return test(row, e.slice(0, i), e.slice(i + 1)); })) return false; } else if (!test(row, k, v)) return false; } return true; };
    const see = (row) => !isUser || !me || visible(t, row, me.id);
    const visible = (tb, r, id) => { const orgs = T("org_members").filter((m) => m.user_id === id).map((m) => m.org_id); const roles = T("org_roles").filter((x) => orgs.includes(x.org_id)).map((x) => x.id);
      if (tb === "profiles") return r.id === id; if (tb === "organizations") return orgs.includes(r.id); if (["org_members", "org_roles", "org_bills", "org_payments"].includes(tb)) return orgs.includes(r.org_id);
      if (["cv_screens", "candidate_invites", "org_interview_reports", "org_share_links"].includes(tb)) return roles.includes(r.org_role_id); if (tb === "ticket_messages") return T("support_tickets").some((x) => x.id === r.ticket_id && x.user_id === id); return r.user_id === id; };
    let rows, status = 200;
    if (meth === "GET" || meth === "HEAD") rows = T(t).filter((r) => match(r) && see(r));
    else if (meth === "POST") {
      const b = await req.json(); rows = []; for (const it of [].concat(b)) {
        const keys = (q.get("on_conflict") || (UNIQUE[t] || []).join(",") || "id").split(","); const dup = T(t).find((r) => keys.every((k) => it[k] !== undefined && it[k] !== null && r[k] === it[k]));
        if (dup) { if (pref.includes("merge-duplicates")) { Object.assign(dup, it); rows.push(dup); continue; } if (pref.includes("ignore-duplicates")) continue; return J({ message: "duplicate key", code: "23505" }, 409); }
        const row = { id: randomUUID(), created_at: new Date().toISOString(), ...(DEFAULTS[t] || {}), ...(TOKENS[t] ? { [TOKENS[t]]: randomBytes(32).toString("hex") } : {}), ...it }; T(t).push(row); rows.push(row); } status = 201; }
    else if (meth === "PATCH") { const b = await req.json(); rows = T(t).filter(match); rows.forEach((r) => Object.assign(r, b)); }
    else if (meth === "DELETE") { rows = T(t).filter(match); db[t] = T(t).filter((r) => !rows.includes(r)); }
    const total = rows.length;
    if (q.get("order")) for (const part of q.get("order").split(",").reverse()) { const [c, dir] = part.split("."); rows = [...rows].sort((a, b) => { const x = num(a[c] ?? null), y = num(b[c] ?? null); if (x === y) return 0; if (x === null || x === undefined) return 1; if (y === null || y === undefined) return -1; return (x < y ? -1 : 1) * (dir === "desc" ? -1 : 1); }); }
    const off = +(q.get("offset") || 0); if (q.get("limit")) rows = rows.slice(off, off + +q.get("limit"));
    const h = { "content-range": `${rows.length ? `0-${rows.length - 1}` : "*"}/${total}` };
    if (meth === "HEAD") return new Response(null, { status: 200, headers: h });
    if (meth !== "GET" && !pref.includes("return=representation")) return new Response(null, { status: status === 201 ? 201 : 204, headers: h });
    const out = rows.map((r) => project(t, r, q.get("select")));
    if (accept.includes("vnd.pgrst.object")) { if (out.length !== 1) return J({ code: "PGRST116", message: "0 rows", details: `The result contains ${out.length} rows` }, 406); return J(out[0], status, h); }
    return J(out, status, h);
  };
}
