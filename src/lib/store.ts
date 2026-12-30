import "server-only";
import { get, put, list, del, BlobPreconditionFailedError } from "@vercel/blob";
import { getStore, type Store } from "@netlify/blobs";
import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// Everything is kept as small JSON records in private Vercel Blob storage, apart from Proveo's own database.
// Each write says which version it is changing, so two people saving at once can't silently undo each other.
// On a developer's machine the same records are files in .data/.

// On Netlify the same records live in its own private storage, which every function of the site can open without a key.
const NETLIFY = process.env.HOST_NAME === "netlify"; // test copies share the site's storage there, so theirs has a name of its own
// Next.js keeps a second copy of every answer, and the storage library then waits for ever when it drops the body of a "not there".
// So such an answer is handed on without a body.
const bare = async (u: RequestInfo | URL, i?: RequestInit) => { const r = await fetch(u, { ...i, cache: "no-store" }); return r.ok ? r : new Response(null, { status: r.status, headers: r.headers }); };
const store = (): Store => getStore({ name: process.env.PLACE === "production" ? "records" : "test-records", consistency: "strong", fetch: bare });

type Rec<T> = { data: T; rev: string };
const REMOTE = !NETLIFY && Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const DIR = path.join(process.cwd(), ".data");
const file = (key: string) => path.join(DIR, key.replace(/[^a-zA-Z0-9/_.-]/g, "_"));
const tag = (s: string | Buffer) => crypto.createHash("sha1").update(s).digest("hex");
if (!REMOTE && !NETLIFY && process.env.VERCEL) console.error("Storage is not connected: records will not be kept.");

export async function read<T>(key: string): Promise<Rec<T> | null> {
  if (NETLIFY) { const r = await store().getWithMetadata(key, { type: "json" }); return r?.etag ? { data: r.data as T, rev: r.etag } : null; }
  if (!REMOTE) {
    const s = await fs.readFile(file(key), "utf8").catch(() => null);
    return s === null ? null : { data: JSON.parse(s) as T, rev: tag(s) };
  }
  const r = await get(key, { access: "private", useCache: false, headers: { "accept-encoding": "identity" } });
  if (!r || r.statusCode !== 200) return null;
  return { data: (await new Response(r.stream).json()) as T, rev: strong(r.blob.etag) };
}

/** On a developer's machine: one file change at a time. */
const local = globalThis as unknown as { __clinicsQueue?: Promise<unknown> };
const newTmp = () => crypto.randomBytes(4).toString("hex");
function alone<T>(f: () => Promise<T>): Promise<T> {
  const p = (local.__clinicsQueue ?? Promise.resolve()).then(f, f);
  local.__clinicsQueue = p.catch(() => null);
  return p;
}

/** A compressed answer carries a weak tag (W/"…"), but a write must name the strong one. */
const strong = (etag: string) => etag.replace(/^W\//, "").replace(/-(gzip|br|zstd)"$/, '"');

/** Makes a new record. False when that name is already taken. */
export async function create<T>(key: string, data: T): Promise<boolean> {
  const body = JSON.stringify(data);
  if (NETLIFY) return (await store().set(key, body, { onlyIfNew: true })).modified;
  if (!REMOTE) {
    await fs.mkdir(path.dirname(file(key)), { recursive: true });
    return fs.writeFile(file(key), body, { flag: "wx" }).then(() => true, () => false);
  }
  try {
    await put(key, body, { access: "private", addRandomSuffix: false, allowOverwrite: false, contentType: "application/json", cacheControlMaxAge: 60 });
    return true;
  } catch (e) {
    if (/exist/i.test((e as Error).message)) return false;
    throw e;
  }
}

async function swap<T>(key: string, data: T, rev: string): Promise<boolean> {
  const body = JSON.stringify(data);
  if (NETLIFY) return (await store().set(key, body, { onlyIfMatch: rev })).modified;
  if (!REMOTE) {
    return alone(async () => {
      const now = await fs.readFile(file(key), "utf8").catch(() => null);
      if (now === null || tag(now) !== rev) return false;
      const tmp = `${file(key)}.${newTmp()}`;
      await fs.writeFile(tmp, body);
      await fs.rename(tmp, file(key));
      return true;
    });
  }
  try {
    await put(key, body, { access: "private", addRandomSuffix: false, ifMatch: rev, contentType: "application/json", cacheControlMaxAge: 60 });
    return true;
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError || /precondition|etag/i.test((e as Error).message)) return false;
    throw e;
  }
}

/** Reads, changes and saves a record, starting again if someone else saved in between. `edit` returns null to leave it as it is. */
export async function update<T>(key: string, edit: (data: T) => T | null, first?: () => T): Promise<T | null> {
  for (let i = 0; i < 10; i++) {
    const at = await read<T>(key);
    if (!at) {
      if (!first) return null;
      const next = edit(first());
      if (next === null) return null;
      if (await create(key, next)) return next;
    } else {
      const next = edit(at.data);
      if (next === null) return null;
      if (await swap(key, next, at.rev)) return next;
    }
    await new Promise((r) => setTimeout(r, 20 + Math.random() * 90));
  }
  throw new Error(`Busy: ${key.split("/")[0]}`);
}

export async function keys(prefix: string): Promise<string[]> {
  if (NETLIFY) return (await store().list({ prefix })).blobs.map((b) => b.key);
  if (!REMOTE) {
    const dir = path.join(DIR, prefix);
    const all = await fs.readdir(dir).catch(() => [] as string[]);
    return all.filter((n) => !n.includes(".")).map((n) => prefix + n);
  }
  const out: string[] = [];
  let cursor: string | undefined;
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    out.push(...r.blobs.map((b) => b.pathname));
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

export async function remove(key: string) {
  if (NETLIFY) return store().delete(key);
  if (!REMOTE) return void (await fs.rm(file(key), { force: true }));
  await del(key);
}

export async function saveFile(key: string, bytes: Buffer, type: string) {
  if (NETLIFY) return void (await store().set(key, new Uint8Array(bytes).buffer as ArrayBuffer, { metadata: { type } }));
  if (!REMOTE) {
    await fs.mkdir(path.dirname(file(key)), { recursive: true });
    return void (await fs.writeFile(file(key), bytes));
  }
  await put(key, bytes, { access: "private", addRandomSuffix: false, contentType: type, cacheControlMaxAge: 31536000 });
}
export async function readFile(key: string): Promise<Buffer | null> {
  if (NETLIFY) { const b = await store().get(key, { type: "arrayBuffer" }); return b ? Buffer.from(b) : null; }
  if (!REMOTE) return fs.readFile(file(key)).catch(() => null);
  const r = await get(key, { access: "private" });
  return r && r.statusCode === 200 ? Buffer.from(await new Response(r.stream).arrayBuffer()) : null;
}
