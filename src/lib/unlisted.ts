import "server-only";
import { createDecipheriv, scrypt } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

/**
 * A page that opens only for people who were sent its address.
 * The page sits in unlisted/site.bin, encrypted with a key made from the address itself, so neither the page
 * nor the address can be read from the code. To change the page, run scripts/pack-unlisted.mjs and commit the new site.bin.
 */
type Entry = { type: string; body: Buffer };

const ADDRESS = /^[a-z0-9-]{20,64}$/;
const opening = new Map<string, Promise<Map<string, Entry> | null>>(); // Keeps the right address; wrong ones are dropped.

async function open(slug: string): Promise<Map<string, Entry> | null> {
  const raw = await readFile(join(process.cwd(), "unlisted", "site.bin"));
  const key = await new Promise<Buffer>((resolve, reject) =>
    scrypt(slug, raw.subarray(0, 16), 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? reject(e) : resolve(k))),
  );
  const box = createDecipheriv("aes-256-gcm", key, raw.subarray(16, 28));
  box.setAuthTag(raw.subarray(28, 44));
  let plain: Buffer;
  try {
    plain = Buffer.concat([box.update(raw.subarray(44)), box.final()]);
  } catch {
    return null; // Not the right address.
  }
  const files = JSON.parse(gunzipSync(plain).toString("utf8")) as Record<string, { type: string; body: string }>;
  return new Map(Object.entries(files).map(([path, f]) => [path, { type: f.type, body: Buffer.from(f.body, "base64") }]));
}

export async function unlistedFile(slug: string, path: string, mayTry: () => boolean): Promise<Entry | undefined> {
  if (!ADDRESS.test(slug)) return undefined;
  let files = opening.get(slug);
  if (!files) {
    if (!mayTry()) return undefined;
    files = open(slug);
    opening.set(slug, files);
    files.then((f) => f || opening.delete(slug), () => opening.delete(slug));
  }
  return (await files)?.get(path);
}
